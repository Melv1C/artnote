import { describe, expect, it } from 'vite-plus/test';

import { createConcurrencyLimiter } from './concurrency-limiter';

describe(createConcurrencyLimiter, () => {
  it('refuses an address without a free place until one of its requests ends', () => {
    const limiter = createConcurrencyLimiter({ max: 2 });

    expect([limiter.enter('a'), limiter.enter('a'), limiter.enter('a')]).toStrictEqual([
      true,
      true,
      false,
    ]);

    expect(limiter.enter('b')).toBe(true);

    limiter.leave('a');

    expect([limiter.enter('a'), limiter.enter('a')]).toStrictEqual([true, false]);
  });

  it('forgets an address whose requests all ended', () => {
    const limiter = createConcurrencyLimiter({ max: 2 });

    limiter.enter('a');

    limiter.enter('a');

    limiter.leave('a');

    limiter.leave('a');

    expect(limiter.size).toBe(0);
  });
});
