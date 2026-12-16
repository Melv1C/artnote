import type { OxlintConfig } from 'vite-plus/lint';

import { LANDMINES_RULES } from './lint/landmines';
import { OXLINT_OFF, OXLINT_SETTINGS, TEST_RELAXED, UNTYPED } from './lint/oxlint';
import { PACKAGE_RULES, PLAYWRIGHT_RULES, VITEST_PLAYWRIGHT_TWINS } from './lint/packages';
import { PENDING } from './lint/pending';

export const GENERATED = ['src/generated/**', 'src/routeTree.gen.ts'];
export const BUILD_OUTPUT = ['.output/**', '.nitro/**', '.tanstack/**', 'dist/**'];

export const lint = {
  plugins: [
    'eslint',
    'typescript',
    'react',
    'unicorn',
    'oxc',
    'import',
    'promise',
    'vitest',
    'jsx-a11y',
    'node',
  ],
  jsPlugins: [
    { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
    { name: 'tanstack-router', specifier: '@tanstack/eslint-plugin-router' },
    { name: 'tanstack-query', specifier: '@tanstack/eslint-plugin-query' },
    { name: 'zod', specifier: 'eslint-plugin-zod' },
    { name: 'playwright', specifier: 'eslint-plugin-playwright' },
    { name: 'better-tailwindcss', specifier: 'eslint-plugin-better-tailwindcss' },
    { name: 'shadcn', specifier: '@shadcn/lint' },
    { name: 'react-x', specifier: '@eslint-react/eslint-plugin' },
    { name: 'prisma', specifier: 'eslint-plugin-prisma' },
    { name: 'landmines', specifier: '@interfere/landmines' },
  ],
  categories: {
    correctness: 'error',
    suspicious: 'error',
    pedantic: 'error',
    perf: 'error',
    style: 'error',
    restriction: 'error',
  },
  options: { typeAware: true, typeCheck: true },
  settings: { 'better-tailwindcss': { entryPoint: 'src/styles.css' } },
  ignorePatterns: [...GENERATED, ...BUILD_OUTPUT, 'src/components/ui/**'],
  rules: { ...OXLINT_OFF, ...OXLINT_SETTINGS, ...PACKAGE_RULES, ...LANDMINES_RULES, ...PENDING },
  overrides: [
    { files: ['**/*.test.ts', 'e2e/**'], rules: TEST_RELAXED },
    { files: ['public/**'], rules: UNTYPED },
    { files: ['**/*.tsx', 'vite.config.ts'], rules: { 'eslint/max-lines-per-function': 'off' } },
    { files: ['src/routes/**'], rules: { 'react/only-export-components': 'off' } },
    {
      files: ['src/lib/env/**', 'scripts/**', 'prisma/**', '*.config.ts'],
      rules: { 'node/no-process-env': 'off' },
    },
    { files: ['*.config.ts'], rules: { 'import/no-default-export': 'off' } },
    { files: ['scripts/**'], rules: { 'node/no-sync': 'off', 'prisma/no-unsafe': 'off' } },
    { files: ['e2e/**', 'prisma/**', 'scripts/**'], rules: { 'eslint/no-await-in-loop': 'off' } },
    {
      files: ['e2e/**'],
      rules: {
        ...PLAYWRIGHT_RULES,
        'playwright/expect-expect': ['error', { assertFunctionPatterns: ['^expect'] }],
        ...VITEST_PLAYWRIGHT_TWINS,
        'landmines/test-file-names': 'off',
        ...PENDING,
      },
    },
  ],
} satisfies OxlintConfig;
