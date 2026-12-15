// Recreate the end-to-end databases from scratch: drop worker 0's, create, migrate and seed it, then
// copy it for each other worker. Run by Playwright before it builds and starts the app
// (playwright.config.ts), with PRISMA_DATABASE_URL set to worker 0's database of
// scripts/e2e-env.ts. Only those throwaway databases are ever dropped.
import { createPrismaClient } from '../src/lib/db/client';
import { assertLocalDatabase } from './assert-local-db';
import { E2E_WORKERS } from './e2e-env';
import { prepareLocalDatabase } from './local-database';
import {
  databaseName,
  isE2eDatabaseName,
  withDatabase,
  workerDatabaseName,
} from './database-names';

const url = assertLocalDatabase(process.env.PRISMA_DATABASE_URL);
const name = databaseName(url);
if (!isE2eDatabaseName(name)) {
  throw new Error(`Refusing to recreate "${name}": only a <name>_e2e database is throwaway.`);
}

await prepareLocalDatabase({ drop: true });

// A copy of the seeded database for each other worker
const prisma = createPrismaClient(withDatabase(url, 'postgres'));
try {
  for (let worker = 1; worker < E2E_WORKERS; worker++) {
    const copy = workerDatabaseName(name, worker);
    await prisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${copy}" WITH (FORCE)`);
    await prisma.$executeRawUnsafe(`CREATE DATABASE "${copy}" TEMPLATE "${name}"`);
  }
  console.log(`Copied database ${name} for ${E2E_WORKERS - 1} more workers`);
} finally {
  await prisma.$disconnect();
}
