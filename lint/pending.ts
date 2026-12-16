export const PENDING = Object.fromEntries(
  [
    'better-tailwindcss/enforce-canonical-classes',
    'better-tailwindcss/enforce-consistent-class-order',
    'import/no-relative-parent-imports',
  ].map(rule => [rule, 'off' as const]),
);
