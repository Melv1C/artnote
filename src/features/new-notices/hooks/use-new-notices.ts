import { skipToken, useQuery } from '@tanstack/react-query';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { useAuth } from '@/features/auth/hooks/use-auth';
import { syncSeenNotices } from '@/features/new-notices/actions/new-notice-mutations';
import { fetchNoticesPublishedSince } from '@/features/new-notices/actions/new-notice-queries';
import {
  isNewNotice,
  mergeSeenNotices,
  type SeenNotices,
} from '@/features/new-notices/lib/new-notices';
import { readStorage, writeStorage } from '@/lib/browser-storage';
import { SeenNoticesSchema } from '@/schemas/new-notices';

const STORAGE_KEY = 'artnote:seen-notices';

let seen: SeenNotices | null = null;
let accountId: string | null = null;
const listeners = new Set<() => void>();

function readStored() {
  try {
    return SeenNoticesSchema.parse(JSON.parse(readStorage(STORAGE_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

function current() {
  seen ??= readStored() ?? { seenAt: Date.now(), opened: {} };

  return seen;
}

function store(next: SeenNotices) {
  seen = next;

  writeStorage(STORAGE_KEY, JSON.stringify(next));

  for (const listener of listeners) {
    listener();
  }
}

function record(change: SeenNotices) {
  store(mergeSeenNotices(current(), change));

  if (!accountId) {
    return;
  }

  void sync();
}

async function sync() {
  try {
    const account = await syncSeenNotices({ data: current() });

    store(mergeSeenNotices(current(), account));
  } catch (error) {
    console.error('Syncing the seen notices failed:', error);
  }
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
    if (publishedAt <= current().seenAt) {
      return;
    }

    record({ seenAt: 0, opened: { [notice.id]: Math.max(Date.now(), publishedAt) } });
  }, [notice.id, publishedAt]);
}

/**
 * Opening the notices list: nothing is new any more, but the list still tags what was new when
 * it opened. Returns that earlier state, for `ShownSeenNotices`.
 */
export function useOpenNoticesList() {
  const [shownWith, setShownWith] = useState<SeenNotices>();
  const opened = useRef(false);

  useEffect(() => {
    if (opened.current) {
      return;
    }

    opened.current = true;

    setShownWith(current());

    record({ seenAt: Date.now(), opened: {} });
  }, []);

  return shownWith;
}

/** The state the notices below judge "new" by, instead of the current one. */
export const ShownSeenNotices = createContext<SeenNotices | undefined>(undefined);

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
    queryFn: seenNotices
      ? async () => fetchNoticesPublishedSince({ data: seenNotices.seenAt })
      : skipToken,
  });

  return data?.some(notice => isNewNotice(notice, seenNotices)) === true;
}
