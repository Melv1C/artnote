import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig, loadEnv } from 'vite-plus';

import { BUILD_OUTPUT, GENERATED, lint } from './lint.config';
import { DEFAULT_BASE_URL, portOf } from './src/lib/env/base-url';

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
          // PROTOTYPE: WebGL only reads images of its own origin (variant F)
          '/prototype-images/**': { proxy: 'https://files.artnote.melvyn.be/**' },
          '/stats/script.js': { proxy: 'https://cloud.umami.is/script.js' },
          '/stats/api/send': { proxy: 'https://gateway.umami.is/api/send' },
        },
      }),
    ],

    test: {
      include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
      environment: 'node',
    },

    lint,

    fmt: {
      printWidth: 100,
      singleQuote: true,
      trailingComma: 'all',
      arrowParens: 'avoid',
      sortPackageJson: false,
      sortImports: true,
      ignorePatterns: [...GENERATED, ...BUILD_OUTPUT, 'bun.lock'],
    },

    staged: {
      '*': 'vp check --fix',
    },
  };
});
