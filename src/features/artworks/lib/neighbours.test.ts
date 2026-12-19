import { describe, expect, it } from 'vite-plus/test';

import { neighbours } from './neighbours';

const entries = [{ id: 'a' }, { id: 'b' }, { id: 'b' }, { id: 'c' }];

describe(neighbours, () => {
  it('has none before the first entry or after the last', () => {
    expect(neighbours(entries, 0)).toStrictEqual({ previous: undefined, next: { id: 'b' } });
    expect(neighbours(entries, 3)).toStrictEqual({ previous: { id: 'b' }, next: undefined });
  });

  it('skips the same notice shown twice in a row', () => {
    expect(neighbours(entries, 1)).toStrictEqual({ previous: { id: 'a' }, next: { id: 'c' } });
    expect(neighbours(entries, 2)).toStrictEqual({ previous: { id: 'a' }, next: { id: 'c' } });
  });

  it('has none for a notice that left the list', () => {
    expect(neighbours(entries, -1)).toStrictEqual({ previous: undefined, next: undefined });
  });
});
