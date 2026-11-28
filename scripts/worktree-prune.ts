// Drop the databases of removed worktrees (`vp run worktree:prune`; `--dry-run` only lists them):
// every database worktree:setup named, `artnote_<branch>_<path hash>` and its `_e2e` copy, whose
// path hash matches no checkout `git worktree list` prints. Any other database is left alone.
import { createPrismaClient } from '../src/lib/prisma-client';
import { assertLocalDatabase } from './assert-local-db';
import { checkoutPaths } from './checkouts';
import { loadEnvFiles } from './env-files';
import { databasePathHash, pathHash } from './worktree-env';

const dryRun = process.argv.includes('--dry-run');

loadEnvFiles();
const server = new URL(assertLocalDatabase(process.env.PRISMA_DATABASE_URL));
server.pathname = '/postgres';
const live = new Set(checkoutPaths().map(pathHash));

const prisma = createPrismaClient(server.href);
try {
  const databases = await prisma.$queryRaw<{ datname: string }[]>`SELECT datname FROM pg_database`;
  const removed = databases
    .map(({ datname }) => datname)
    .filter(name => {
      const hash = databasePathHash(name);
      return hash !== null && !live.has(hash);
    });
  for (const name of removed) {
    if (dryRun) {
      console.log(`Would drop database ${name}`);
      continue;
    }
    // FORCE: a dev server left running in a removed worktree still holds connections
    await prisma.$executeRawUnsafe(`DROP DATABASE "${name}" WITH (FORCE)`);
    console.log(`Dropped database ${name}`);
  }
  if (removed.length === 0) console.log('No database to drop.');
} finally {
  await prisma.$disconnect();
}
