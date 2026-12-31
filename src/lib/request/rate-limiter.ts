export const TOO_MANY_REQUESTS = 'Trop de requêtes. Réessayez plus tard.';

/**
 * Accept at most `max` requests per address in any `windowMs`, counted in memory. A refused request
 * does not count. An address that sent nothing accepted for a whole window is forgotten.
 */
export function createRateLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const acceptedAt = new Map<string, number[]>();

  const forgetIdle = (windowStart: number) => {
    for (const [address, times] of acceptedAt) {
      if (times.some(time => time > windowStart)) {
        return;
      }

      acceptedAt.delete(address);
    }
  };

  return {
    accepts(address: string, now = Date.now()) {
      const windowStart = now - windowMs;

      forgetIdle(windowStart);

      const recent = (acceptedAt.get(address) ?? []).filter(time => time > windowStart);

      if (recent.length >= max) {
        return false;
      }

      // WARNING: deleted first so the map stays ordered by last request, which `forgetIdle` relies on
      acceptedAt.delete(address);

      acceptedAt.set(address, [...recent, now]);

      return true;
    },
    get size() {
      return acceptedAt.size;
    },
  };
}
