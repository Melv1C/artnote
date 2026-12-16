export const PENDING = Object.fromEntries(
  [
    'eslint/require-unicode-regexp',
    'better-tailwindcss/enforce-canonical-classes',
    'better-tailwindcss/enforce-consistent-class-order',
    'better-tailwindcss/no-deprecated-classes',
    'better-tailwindcss/no-unknown-classes',
    'eslint/curly',
    'import/no-relative-parent-imports',
    'shadcn/no-arbitrary-values',
    'shadcn/no-inline-styles',
    'shadcn/no-raw-colors',
    'shadcn/no-restyle',
    'shadcn/require-static-classes',
    'vitest/prefer-strict-equal',
  ].map(rule => [rule, 'off' as const]),
);
