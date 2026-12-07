import { useAuth } from '@/features/auth/hooks/use-auth';
import { SeenNoticesSchema } from '@/schemas/new-notices';
import { useQuery } from '@tanstack/react-query';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { syncSeenNotices } from '../actions/new-notice-mutations';
import { fetchNoticesPublishedSince } from '../actions/new-notice-queries';
import { isNewNotice, mergeSeenNotices, type SeenNotices } from '../lib/new-notices';

// What this browser has seen, shared by every component, kept in localStorage, and merged into
// the signed-in account (GLOSSARY.md, "New notice")

const STORAGE_KEY = 'artnote:seen-notices';

let seen: SeenNotices | null = null;
let accountId: string | null = null;
const listeners = new Set<() => void>();

function readStored(): SeenNotices | null {
  try {
    const result = SeenNoticesSchema.safeParse(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'),
    );
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** The browser's state, read once; a first visit starts now, so nothing is new to it. */
function current(): SeenNotices {
  seen ??= readStored() ?? { seenAt: Date.now(), opened: {} };
  return seen;
}

function store(next: SeenNotices) {
  seen = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or blocked storage: the memory copy lasts until the page reloads
  }
  for (const listener of listeners) listener();
}

/** Merge into the browser's state and, signed in, into the account's. Merging never goes back. */
function record(change: SeenNotices) {
  store(mergeSeenNotices(current(), change));
  if (!accountId) return;
  syncSeenNotices({ data: current() })
    .then(account => store(mergeSeenNotices(current(), account)))
    .catch(error => console.error('Syncing the seen notices failed:', error));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Start tracking on the reader's pages, and sync with the account once signed in. */
export function useTrackSeenNotices() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  useEffect(() => {
    accountId = userId;
    record(current());
  }, [userId]);
}

/** Opening a notice's page: that notice is no longer new. Only new notices are recorded. */
export function useMarkNoticeOpened(notice: { id: string; publishedAt: Date | null }) {
  const publishedAt = notice.publishedAt?.getTime() ?? 0;
  useEffect(() => {
    if (publishedAt <= current().seenAt) return;
    // Never before its publication, even on a browser clock that runs late
    record({ seenAt: 0, opened: { [notice.id]: Math.max(Date.now(), publishedAt) } });
  }, [notice.id, publishedAt]);
}

/**
 * Opening the notices list: nothing is new any more, but the list still tags what was new when
 * it opened. Returns that earlier state, for `ShownSeenNotices`.
 */
export function useOpenNoticesList(): SeenNotices | undefined {
  const [shownWith, setShownWith] = useState<SeenNotices>();
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    setShownWith(current());
    record({ seenAt: Date.now(), opened: {} });
  }, []);
  return shownWith;
}

/** The state the notices below judge "new" by, instead of the current one. */
export const ShownSeenNotices = createContext<SeenNotices | undefined>(undefined);

/** Nothing is new during server rendering and hydration. */
function useSeenNotices() {
  return useSyncExternalStore(
    subscribe,
    () => seen,
    () => null,
  );
}

export function useIsNewNotice(notice: { id: string; publishedAt: Date | null }) {
  const shownWith = useContext(ShownSeenNotices);
  const seenNotices = useSeenNotices();
  return isNewNotice(notice, shownWith ?? seenNotices);
}

/** Whether any published notice is new to the reader. */
export function useHasNewNotices() {
  const seenNotices = useSeenNotices();
  const { data } = useQuery({
    queryKey: ['new-notices', 'published-since', seenNotices?.seenAt],
    queryFn: () => fetchNoticesPublishedSince({ data: seenNotices!.seenAt }),
    enabled: !!seenNotices,
  });
  return !!data?.some(notice => isNewNotice(notice, seenNotices));
}
