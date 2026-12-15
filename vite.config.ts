import landminesPedantic from '@interfere/landmines/configs/pedantic.json' with { type: 'json' };
import landminesRestriction from '@interfere/landmines/configs/restriction.json' with { type: 'json' };
import landminesStyle from '@interfere/landmines/configs/style.json' with { type: 'json' };
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig, loadEnv } from 'vite-plus';
import type { OxlintConfig } from 'vite-plus/lint';
import { DEFAULT_BASE_URL, portOf } from './src/lib/env/base-url';

const GENERATED = ['src/generated/**', 'src/routeTree.gen.ts'];
const BUILD_OUTPUT = ['.output/**', '.nitro/**', '.tanstack/**', 'dist/**'];

// WARNING: JSON imports widen each rule severity to string
const LANDMINES = [landminesPedantic, landminesStyle, landminesRestriction] as OxlintConfig[];

export default defineConfig(({ mode }) => {
  const { BASE_URL = DEFAULT_BASE_URL } = loadEnv(mode, process.cwd(), '');
  // WARNING: Better Auth rejects sign-ins from any origin other than BASE_URL: never fall back to another port
  const listen = { port: portOf(BASE_URL), strictPort: true };

  return {
    server: listen,
    preview: listen,
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [
      tailwindcss(),
      tanstackStart({
        srcDirectory: 'src',
      }),
      // WARNING: React's Vite plugin must come after the Start plugin
      viteReact(),
      nitro({
        // WARNING: a stray VERCEL_ENV in .env would switch the build to Vercel output
        preset: 'node-server',
        routeRules: {
          '/stats/script.js': { proxy: 'https://cloud.umami.is/script.js' },
          '/stats/api/send': { proxy: 'https://gateway.umami.is/api/send' },
        },
      }),
    ],

    test: {
      include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
      environment: 'node',
    },

    lint: {
      plugins: ['typescript', 'react', 'unicorn', 'oxc', 'vitest', 'import', 'promise'],
      jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
      extends: LANDMINES,
      categories: {
        correctness: 'error',
      },
      options: {
        typeAware: true,
        typeCheck: true,
      },
      ignorePatterns: [...GENERATED, ...BUILD_OUTPUT, 'src/components/ui/**'],
      rules: {
        'vite-plus/prefer-vite-plus-imports': 'error',
        'vitest/valid-expect': ['error', { maxArgs: 2 }],
        'landmines/declared-test-inputs': 'error',
        'landmines/max-exports-per-module': 'error',
        'landmines/max-file-lines': 'error',
        'landmines/max-files-per-directory': 'error',
        'landmines/no-prefix-cluster': 'error',
        'landmines/no-explicit-return-types': 'error',
        'landmines/no-inline-hex-encoding': 'error',
        'landmines/padding-between-statements': 'error',
        'landmines/no-comments': ['error', { allow: ['WARNING'] }],
        'landmines/no-scripts-directory': 'off',
        'landmines/package-scripts': 'off',
      },
      overrides: [{ files: ['e2e/**'], rules: { 'landmines/test-file-names': 'off' } }],
    },

    fmt: {
      printWidth: 100,
      singleQuote: true,
      trailingComma: 'all',
      arrowParens: 'avoid',
      sortPackageJson: false,
      ignorePatterns: [...GENERATED, ...BUILD_OUTPUT, 'bun.lock'],
    },

    staged: {
      '*': 'vp check --fix',
    },
  };
});
