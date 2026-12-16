import type { OxlintConfig } from 'vite-plus/lint';

import { severity } from './severity';

type Rules = NonNullable<OxlintConfig['rules']>;

export const LANDMINES_RULES: Rules = {
  ...severity('landmines', 'error', [
    'colocated-tests',
    'max-exports-per-module',
    'max-files-per-directory',
    'no-clipboard-read-text',
    'no-cold-import-in-test',
    'no-cold-start-in-test',
    'no-elapsed-time-bound',
    'no-explicit-return-types',
    'no-flake-masking',
    'no-github-scripts',
    'no-imported-mutation',
    'no-inline-hex-encoding',
    'no-parameter-branch',
    'no-prefix-cluster',
    'no-project-max-workers',
    'no-self-container-query',
    'no-shared-signal',
    'no-silent-catch',
    'no-stale-render-assertion',
    'no-styling-class-assertion',
    'no-test-doubles',
    'no-unsignaled-poll',
    'package-exports',
    'padding-between-statements',
    'strict-msw',
    'test-dir-only-cross-functional',
    'test-file-names',
  ]),
  'landmines/no-comments': ['error', { allow: ['WARNING'] }],
};
