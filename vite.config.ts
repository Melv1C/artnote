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
        compressPublicAssets: { gzip: true, brotli: true },
        plugins: ['./src/features/analytics/actions/log-umami-errors.ts'],
        serverEntry: './src/lib/request/server-entry.ts',
        handlers: [
          // WARNING: Nitro serves the static files before this middleware, so they are not limited
          { route: '/**', middleware: true, handler: './src/lib/request/limit-middleware.ts' },
          { route: '/stats/**', handler: './src/features/analytics/actions/umami-proxy.ts' },
        ],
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
