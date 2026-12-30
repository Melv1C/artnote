import { describe, expect, it } from 'vite-plus/test';

import { VIEW_DEDUPLICATION_WINDOW_MS, viewRecordsExpireBefore } from './view-count';

describe(viewRecordsExpireBefore, () => {
  it('never prunes a record still inside the deduplication window', () => {
    const now = new Date('2026-11-20T12:00:00Z');
    const cutoff = viewRecordsExpireBefore(now);

    expect(now.getTime() - cutoff.getTime()).toBeGreaterThanOrEqual(VIEW_DEDUPLICATION_WINDOW_MS);
  });
});
