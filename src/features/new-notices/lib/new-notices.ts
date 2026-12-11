// Which published notices are new to a reader: published after the reader last opened
// the notices list, and not opened since it was published.

/** What a reader has seen, as milliseconds since the epoch. */
export interface SeenNotices {
  /** When the reader last opened the notices list, or first visited */
  seenAt: number;
  /** Notices opened since `seenAt`, by id, with when each was opened */
  opened: Record<string, number>;
}

/** Whether a notice is new to the reader; never before their first visit is recorded. */
export function isNewNotice(
  notice: { id: string; publishedAt: Date | null },
  seen: SeenNotices | null,
): boolean {
  if (!seen || !notice.publishedAt) return false;
  const publishedAt = notice.publishedAt.getTime();
  return publishedAt > seen.seenAt && (seen.opened[notice.id] ?? 0) < publishedAt;
}

/**
 * Combine what two places recorded (a browser and an account): the later date wins, each notice
 * keeps its latest opening, and openings that date has passed are dropped (they can no longer
 * hide a notice).
 */
export function mergeSeenNotices(a: SeenNotices, b: SeenNotices): SeenNotices {
  const seenAt = Math.max(a.seenAt, b.seenAt);
  const opened: Record<string, number> = {};
  for (const [id, at] of [...Object.entries(a.opened), ...Object.entries(b.opened)]) {
    if (at > seenAt && at > (opened[id] ?? 0)) opened[id] = at;
  }
  return { seenAt, opened };
}
