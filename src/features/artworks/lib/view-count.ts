/** A notice's view counts once per client IP in this window. */
export const VIEW_DEDUPLICATION_WINDOW_MS = 30 * 60 * 1000;

/** Deduplication records are kept a day: well past the window, so pruning never re-opens one. */
export const VIEW_RECORD_RETENTION_MS = 24 * 60 * 60 * 1000;

export const viewRecordsExpireBefore = (now: Date) =>
  new Date(now.getTime() - VIEW_RECORD_RETENTION_MS);
