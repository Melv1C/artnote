export const PENDING = Object.fromEntries(
  ['import/no-relative-parent-imports'].map(rule => [rule, 'off' as const]),
);
