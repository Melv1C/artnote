import type { OxlintConfig } from 'vite-plus/lint';

import { severity } from './severity';

type Rules = NonNullable<OxlintConfig['rules']>;

export const OXLINT_OFF: Rules = {
  ...severity('eslint', 'off', [
    'func-style',
    'id-length',
    'max-statements',
    'no-console',
    'no-magic-numbers',
    'no-ternary',
    'no-undef',
    'no-undefined',
    'one-var',
    'require-await',
    'sort-imports',
    'sort-keys',
  ]),
  ...severity('typescript', 'off', [
    'consistent-return',
    'explicit-function-return-type',
    'explicit-module-boundary-types',
    'no-confusing-void-expression',
    'prefer-readonly-parameter-types',
  ]),
  ...severity('react', 'off', [
    'forbid-component-props',
    'jsx-filename-extension',
    'jsx-max-depth',
    'jsx-no-literals',
    'jsx-props-no-spreading',
    'no-multi-comp',
    'react-in-jsx-scope',
  ]),
  ...severity('oxc', 'off', [
    'no-async-await',
    'no-optional-chaining',
    'no-rest-spread-properties',
  ]),
  ...severity('import', 'off', [
    'consistent-type-specifier-style',
    'exports-last',
    'max-dependencies',
    'group-exports',
    'no-named-export',
    'no-nodejs-modules',
    'prefer-default-export',
    'unambiguous',
  ]),
  ...severity('unicorn', 'off', [
    'no-negated-condition',
    'no-nested-ternary',
    'no-null',
    'prefer-top-level-await',
  ]),
  ...severity('vitest', 'off', [
    'consistent-test-filename',
    'no-importing-vitest-globals',
    'prefer-expect-assertions',
    'prefer-to-be-falsy',
    'prefer-to-be-truthy',
    'require-hook',
    'require-test-timeout',
  ]),
  'node/no-top-level-await': 'off',
};

export const OXLINT_SETTINGS: Rules = {
  'eslint/max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
  'eslint/no-void': ['error', { allowAsStatement: true }],
  'eslint/no-use-before-define': ['error', { functions: false }],
  'eslint/no-underscore-dangle': ['error', { allow: ['_count'] }],
  'eslint/class-methods-use-this': ['error', { exceptMethods: ['componentDidCatch'] }],
  'react/jsx-handler-names': ['error', { eventHandlerPrefix: 'handle|on' }],
  'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],
  'typescript/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true } }],
  'typescript/strict-boolean-expressions': ['error', { allowNullableString: true }],
  'unicorn/no-useless-undefined': ['error', { checkArguments: false }],
  'unicorn/filename-case': ['error', { case: 'kebabCase', ignore: [String.raw`^\$`] }],
  'unicorn/import-style': ['error', { styles: { 'node:path': { named: true } } }],
  'import/no-namespace': ['error', { ignore: ['zod'] }],
  'import/no-unassigned-import': [
    'error',
    { allow: ['**/*.css', '@tanstack/react-start/server-only'] },
  ],
  'typescript/only-throw-error': [
    'error',
    {
      allow: [
        { from: 'package', package: '@tanstack/router-core', name: ['NotFoundError', 'Redirect'] },
      ],
    },
  ],
  'vitest/valid-expect': ['error', { maxArgs: 2 }],
  'vitest/valid-title': ['error', { ignoreTypeOfDescribeName: true }],
};

export const UNTYPED: Rules = severity('typescript', 'off', [
  'no-unsafe-argument',
  'no-unsafe-assignment',
  'no-unsafe-call',
  'no-unsafe-member-access',
  'no-unsafe-return',
  'strict-boolean-expressions',
]);

export const TEST_RELAXED: Rules = {
  'eslint/max-lines-per-function': 'off',
  'node/no-sync': 'off',
  ...UNTYPED,
  'eslint/no-script-url': 'off',
  ...severity('typescript', 'off', ['no-non-null-assertion', 'no-unsafe-type-assertion']),
};
