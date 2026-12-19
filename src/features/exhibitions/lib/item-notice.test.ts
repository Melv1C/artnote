import { describe, expect, it } from 'vite-plus/test';

import { visibleNotice } from './item-notice';

const published = { status: 'PUBLISHED', publishedAt: new Date('2026-12-01T00:00:00Z') };

describe(visibleNotice, () => {
  it('shows a published notice', () => {
    expect(visibleNotice(published)).toBe(published);
  });

  it.each(['DRAFT', 'ARCHIVED'])('hides a notice in status %s', status => {
    expect(visibleNotice({ status, publishedAt: null })).toBeNull();
  });

  it('shows nothing for an item without a notice', () => {
    expect(visibleNotice(null)).toBeNull();
  });
});
