// What ArtNote sends to Umami: which page views, the notice reading event, the
// install prompt's events and the notifications invitation and bell's events.

import type { InstallPlatform } from '@/features/install/lib/install-prompt';

/** The parts of the router's state a page view depends on. */
interface PageState {
  location: { pathname: string; searchStr: string };
  /** The location once its page has loaded: behind `location` while a navigation is under way */
  resolvedLocation?: { pathname: string };
  matches: { staticData: { measured?: boolean } }[];
}

/**
 * The path to send a page view for, with its `utm_*` parameters, or undefined: while a navigation
 * is under way, when the matches can still be the previous page's, and on a page one of whose
 * routes declares `measured: false`.
 */
export function measuredPagePath({
  location,
  resolvedLocation,
  matches,
}: PageState): string | undefined {
  if (resolvedLocation?.pathname !== location.pathname) return undefined;
  if (matches.some(match => match.staticData.measured === false)) return undefined;
  const utm = [...new URLSearchParams(location.searchStr)].filter(([key]) =>
    key.startsWith('utm_'),
  );
  const query = new URLSearchParams(utm).toString();
  return query ? `${location.pathname}?${query}` : location.pathname;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** The reading-time brackets, shortest first: a reading falls in the first one it is shorter than. */
export const READING_TIME_BRACKETS = [
  { name: '<30s', belowMs: 30 * SECOND },
  { name: '30s–2min', belowMs: 2 * MINUTE },
  { name: '2–5min', belowMs: 5 * MINUTE },
  { name: '>5min', belowMs: Infinity },
] as const;

export type ReadingTimeBracket = (typeof READING_TIME_BRACKETS)[number]['name'];

export function readingTimeBracket(durationMs: number): ReadingTimeBracket {
  const bracket =
    READING_TIME_BRACKETS.find(({ belowMs }) => durationMs < belowMs) ??
    READING_TIME_BRACKETS[READING_TIME_BRACKETS.length - 1];
  return bracket.name;
}

const NOTICE_READ_EVENT = 'notice_read';

/** Umami keeps event values short; longer titles are cut. */
const MAX_TITLE_LENGTH = 100;

/** The `notice_read` event data: the notice, its title for readable reports, and the bracket. */
export function noticeReadingEvent({
  noticeId,
  title,
  durationMs,
}: {
  noticeId: string;
  title: string;
  durationMs: number;
}) {
  return {
    name: NOTICE_READ_EVENT,
    data: {
      noticeId,
      title: title.slice(0, MAX_TITLE_LENGTH),
      bracket: readingTimeBracket(durationMs),
    },
  };
}

const INSTALL_PROMPT_EVENTS = {
  opened: 'install_prompt_opened',
  dismissed: 'install_prompt_dismissed',
  installed: 'app_installed',
} as const;

/** An install prompt event, with the install flow the reader was offered. */
export function installPromptEvent(
  kind: keyof typeof INSTALL_PROMPT_EVENTS,
  platform: InstallPlatform,
) {
  return { name: INSTALL_PROMPT_EVENTS[kind], data: { platform } };
}

/** The notifications invitation and bell's events: a device subscribed or unsubscribed. */
export const PUSH_EVENTS = {
  subscribed: 'push_subscribed',
  unsubscribed: 'push_unsubscribed',
} as const;
