import { describe, expect, it } from 'vite-plus/test';

import { createRateLimiter } from './rate-limiter';

const START = Date.parse('2026-12-30T12:00:00Z');

const times = (count: number, call: () => boolean) => Array.from({ length: count }, call);

describe(createRateLimiter, () => {
  it('refuses an address above the limit and still accepts another one', () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 10_000 });

    expect(times(4, () => limiter.accepts('203.0.113.1', START))).toStrictEqual([
      true,
      true,
      true,
      false,
    ]);

    expect(limiter.accepts('203.0.113.2', START)).toBe(true);
  });

  it('counts the requests of any window, not of fixed ones', () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 10_000 });

    limiter.accepts('203.0.113.1', START);

    times(2, () => limiter.accepts('203.0.113.1', START + 9000));

    expect(limiter.accepts('203.0.113.1', START + 9999)).toBe(false);

    expect(times(2, () => limiter.accepts('203.0.113.1', START + 10_000))).toStrictEqual([
      true,
      false,
    ]);
  });

  it('forgets the addresses that sent nothing for a whole window', () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 10_000 });

    limiter.accepts('203.0.113.1', START);

    limiter.accepts('203.0.113.2', START);

    limiter.accepts('203.0.113.1', START + 5000);

    expect(limiter.size).toBe(2);

    limiter.accepts('203.0.113.3', START + 10_000);

    expect(limiter.size).toBe(2);

    limiter.accepts('203.0.113.3', START + 15_000);

    expect(limiter.size).toBe(1);
  });
});
