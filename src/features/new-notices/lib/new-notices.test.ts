import { describe, expect, it } from 'vite-plus/test';

import { isNewNotice, mergeSeenNotices } from './new-notices';

const MON = Date.parse('2026-12-07T10:00:00Z');
const TUE = Date.parse('2026-12-08T10:00:00Z');
const WED = Date.parse('2026-12-09T10:00:00Z');

const notice = (publishedAt: number) => ({ id: 'n1', publishedAt: new Date(publishedAt) });

describe(isNewNotice, () => {
  it('is new when published after the reader last opened the notices list', () => {
    expect(isNewNotice(notice(TUE), { seenAt: MON, opened: {} })).toBe(true);
    expect(isNewNotice(notice(MON), { seenAt: TUE, opened: {} })).toBe(false);
  });

  it('is no longer new once the reader opened it', () => {
    expect(isNewNotice(notice(TUE), { seenAt: MON, opened: { n1: WED } })).toBe(false);
  });

  it('is new again when published again after the reader opened it', () => {
    expect(isNewNotice(notice(WED), { seenAt: MON, opened: { n1: TUE } })).toBe(true);
  });

  it('is never new before the reader’s first visit is recorded, nor when not published', () => {
    expect(isNewNotice(notice(TUE), null)).toBe(false);
    expect(isNewNotice({ id: 'n1', publishedAt: null }, { seenAt: MON, opened: {} })).toBe(false);
  });
});

describe(mergeSeenNotices, () => {
  it('keeps the later date and the opened notices it has not passed', () => {
    const browser = { seenAt: MON, opened: { a: TUE, b: WED } };
    const account = { seenAt: TUE, opened: { b: TUE, c: WED } };

    expect(mergeSeenNotices(browser, account)).toStrictEqual({
      seenAt: TUE,
      opened: { b: WED, c: WED },
    });

    expect(mergeSeenNotices(account, browser)).toStrictEqual({
      seenAt: TUE,
      opened: { b: WED, c: WED },
    });
  });
});
