// This repo's checkouts and their env files. No imports from node_modules: preflight.ts reads them
// before `vp install`.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { ENV_FILES } from './env-files';

// Real paths: on macOS /tmp is /private/tmp
const realPath = (path: string) => (existsSync(path) ? realpathSync(path) : path);

/** Every checkout's real path, the main checkout (the first one `git worktree list` prints) first. */
export function checkoutPaths() {
  const list = execFileSync('git', ['worktree', 'list', '--porcelain'], { encoding: 'utf8' });
  return Array.from(list.matchAll(/^worktree (.+)$/gm), ([, path]) => realPath(path));
}

export const isMainCheckout = () => checkoutPaths()[0] === realPath(process.cwd());

/** What a checkout's env files set, as its tools read them: `.env.local` wins over `.env`. */
export function checkoutEnv(dir: string) {
  const env: Record<string, string> = {};
  for (const file of ENV_FILES.toReversed()) {
    const path = join(dir, file);
    if (existsSync(path)) Object.assign(env, parseEnv(readFileSync(path, 'utf8')));
  }
  return env;
}
