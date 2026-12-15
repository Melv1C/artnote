/** Stable keys for a list of `count` loading placeholders. */
export const skeletonKeys = (count: number) =>
  Array.from({ length: count }, (_, index) => `skeleton-${index}`);
