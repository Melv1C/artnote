/**
 * Let at most `max` requests per address be in progress at once, counted in memory. Each accepted
 * `enter` takes a place, which one `leave` frees.
 */
export function createConcurrencyLimiter({ max }: { max: number }) {
  const inProgress = new Map<string, number>();

  return {
    enter(address: string) {
      const count = inProgress.get(address) ?? 0;

      if (count >= max) {
        return false;
      }

      inProgress.set(address, count + 1);

      return true;
    },
    leave(address: string) {
      const count = inProgress.get(address) ?? 0;

      if (count > 1) {
        inProgress.set(address, count - 1);
      } else {
        inProgress.delete(address);
      }
    },
    get size() {
      return inProgress.size;
    },
  };
}
