// WARNING: no imports from node_modules: this runs before `vp install`
import { existsSync } from 'node:fs';

import { ENV_FILES } from './env-files';

type Command = 'dev' | 'check';

interface SetupState {
  dependencies: boolean;
  envFile: boolean;
  /** PRISMA_DATABASE_URL set in the environment, as CI does instead of a .env */
  databaseUrl: boolean;
  prismaClient: boolean;
}

/** What `command` needs that this checkout lacks, by path. */
export function missingSetup(command: Command, state: SetupState) {
  const missing: string[] = [];

  if (!state.dependencies) {
    missing.push('node_modules');
  }

  if (!state.envFile && (command === 'dev' || !state.databaseUrl)) {
    missing.push('.env');
  }

  if (command === 'dev' && !state.prismaClient) {
    missing.push('src/generated/prisma');
  }

  return missing;
}

if (import.meta.main) {
  const command = process.argv.at(2);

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

    process.exitCode = 1;
  }
}
