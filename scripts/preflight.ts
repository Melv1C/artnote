// Runs first in `vp run dev` and `vp run check` (package.json): stop with the fix when this
// worktree was never set up, instead of a cryptic `prisma: command not found`. Before `dev`, also
// refuse a worktree on a non-local database or on main's database or port, and a port another
// process holds. It imports nothing from node_modules, so it runs before `vp install`.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { DEFAULT_BASE_URL, portOf } from '../src/lib/base-url';
import { assertLocalDatabase, assertNotMainDatabase } from './assert-local-db';
import { checkoutEnv, checkoutPaths, isMainCheckout } from './checkouts';
import { ENV_FILES, loadEnvFiles } from './env-files';

type Command = 'dev' | 'check';

type SetupState = {
  dependencies: boolean;
  envFile: boolean;
  /** PRISMA_DATABASE_URL set in the environment, as CI does instead of a .env */
  databaseUrl: boolean;
  prismaClient: boolean;
};

/** What `command` needs that this checkout lacks, by path. */
export function missingSetup(command: Command, state: SetupState): string[] {
  const missing: string[] = [];
  if (!state.dependencies) missing.push('node_modules');
  // `check` generates the client and needs only the database URL; `dev` reads BASE_URL from .env
  if (!state.envFile && (command === 'dev' || !state.databaseUrl)) missing.push('.env');
  if (command === 'dev' && !state.prismaClient) missing.push('src/generated/prisma');
  return missing;
}

/** A command's output, or null when it fails or is missing (lsof finds nothing, Docker is down). */
function output(command: string, ...args: string[]) {
  try {
    return execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

/** Who listens on `port`: a container and its Compose project, or a process and its folder. */
function portHolder(port: number) {
  const format = '{{.Names}} (Compose project {{.Label "com.docker.compose.project"}})';
  const container = output('docker', 'ps', '--filter', `publish=${port}`, '--format', format);
  if (container) return `the container ${container}`;
  const pid = output('lsof', '-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t')?.split('\n')[0];
  if (!pid) return null;
  const folder = output('lsof', '-a', '-p', pid, '-d', 'cwd', '-Fn')?.match(/^n(.+)$/m)?.[1];
  return `${output('ps', '-o', 'command=', '-p', pid)} (pid ${pid}) in ${folder}`;
}

/** What makes `dev` unsafe to start here, judged on the environment the app will see. */
function devProblem() {
  // As the app does: a variable set in the shell wins over the env files
  loadEnvFiles();
  const port = portOf(process.env.BASE_URL ?? DEFAULT_BASE_URL);
  // A worktree runs on its own local database and port, never main's
  if (!isMainCheckout()) {
    const main = checkoutEnv(checkoutPaths()[0]);
    try {
      assertNotMainDatabase(
        assertLocalDatabase(process.env.PRISMA_DATABASE_URL),
        main.PRISMA_DATABASE_URL,
      );
    } catch (error) {
      return (error as Error).message;
    }
    if (port === portOf(main.BASE_URL ?? DEFAULT_BASE_URL)) {
      return `Port ${port} (BASE_URL) is the main checkout's. Unset BASE_URL in the shell, or delete .env and run \`vp run worktree:setup\`.`;
    }
  }
  const holder = portHolder(port);
  return holder && `Port ${port} (BASE_URL) is taken by ${holder}. Stop it, then try again.`;
}

if (import.meta.main) {
  const command = process.argv[2];
  if (command !== 'dev' && command !== 'check') {
    throw new Error('Usage: vpx scripts/preflight.ts <dev|check>');
  }
  const missing = missingSetup(command, {
    dependencies: existsSync('node_modules/.bin/prisma'),
    envFile: ENV_FILES.some(file => existsSync(file)),
    databaseUrl: Boolean(process.env.PRISMA_DATABASE_URL),
    prismaClient: existsSync('src/generated/prisma/client.ts'),
  });
  if (missing.length > 0) {
    console.error(
      `This checkout is not set up (missing ${missing.join(', ')}).\n` +
        'Run `vp install && vp run worktree:setup`, then try again.',
    );
    process.exit(1);
  }
  const problem = command === 'dev' && devProblem();
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
}
