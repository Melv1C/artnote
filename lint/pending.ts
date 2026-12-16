export const PENDING = Object.fromEntries(
  [
    'better-tailwindcss/enforce-canonical-classes',
    'better-tailwindcss/enforce-consistent-class-order',
    'eslint/curly',
    'import/no-relative-parent-imports',
    'vitest/prefer-strict-equal',
  ].map(rule => [rule, 'off' as const]),
);
