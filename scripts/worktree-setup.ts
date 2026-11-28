// Set up this git worktree (`vp run worktree:setup`, run by t3.json after `vp install`): write
// its .env, start Postgres and MinIO, generate the Prisma client, create its database, migrate and
// seed it (ADR 0007).
import { parse } from 'dotenv';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { basename, join } from 'node:path';
import { portOf } from '../src/lib/base-url';
import { assertLocalDatabase, assertNotMainDatabase } from './assert-local-db';
import { checkoutEnv, checkoutPaths } from './checkouts';
import { loadEnvFiles } from './env-files';
import { buildWorktreeEnv, databaseName, withDatabase, worktreeDatabaseName } from './worktree-env';

const ENV_FILE = '.env';
const FIRST_DEV_PORT = 3100;
const DEV_PORT_RANGE = 900;

const reset = process.argv.includes('--reset');

const checkouts = checkoutPaths();
const [main] = checkouts;
const here = realpathSync('.');
const isMain = here === main;

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { stdio: 'inherit' });

const read = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

/** This worktree's branch, or its folder when detached, as lowercase letters, digits and `_`. */
function worktreeSlug() {
  return (read('git', 'branch', '--show-current').trim() || basename(here))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function isPortFree(port: number) {
  return new Promise<boolean>(resolve => {
    const server = createServer()
      .once('error', () => resolve(false))
      .once('listening', () => server.close(() => resolve(true)))
      .listen(port);
  });
}

/** The dev ports other checkouts' env files name, running or not. */
const takenPorts = () =>
  new Set(
    checkouts
      .filter(dir => dir !== here)
      .flatMap(dir => checkoutEnv(dir).BASE_URL ?? [])
      .map(portOf),
  );

async function pickDevPort(slug: string) {
  const taken = takenPorts();
  // The slug is ASCII ([a-z0-9_]), so code units are characters
  const offset = Array.from(slug, char => char.charCodeAt(0)).reduce(
    (hash, code) => (hash * 31 + code) >>> 0,
    0,
  );
  for (let i = 0; i < DEV_PORT_RANGE; i++) {
    const port = FIRST_DEV_PORT + ((offset + i) % DEV_PORT_RANGE);
    if (!taken.has(port) && (await isPortFree(port))) return port;
  }
  throw new Error(
    `No free port between ${FIRST_DEV_PORT} and ${FIRST_DEV_PORT + DEV_PORT_RANGE - 1}.`,
  );
}

/** The main checkout's .env. Null on main, or when main has none. */
function readMainEnv() {
  if (isMain) return null;
  const file = join(main, ENV_FILE);
  return existsSync(file) ? { file, content: readFileSync(file, 'utf8') } : null;
}

async function writeWorktreeEnv() {
  const slug = worktreeSlug();
  const database = worktreeDatabaseName(slug, here);
  const port = await pickDevPort(slug);
  const mainEnv = readMainEnv();
  const fromMain = parse(mainEnv?.content ?? '');

  const example = readFileSync('.env.example', 'utf8');
  const content = buildWorktreeEnv(example, mainEnv?.content ?? null, {
    BASE_URL: `http://localhost:${port}`,
    // The Docker Postgres of .env.example (compose.yaml), with this worktree's own database
    PRISMA_DATABASE_URL: withDatabase(parse(example).PRISMA_DATABASE_URL ?? '', database),
    // Secrets of its own, unless the main checkout's .env sets them
    ...(!fromMain.BETTER_AUTH_SECRET && {
      BETTER_AUTH_SECRET: randomBytes(32).toString('base64url'),
    }),
    ...(!fromMain.CRON_SECRET && { CRON_SECRET: randomBytes(24).toString('base64url') }),
  });
  // Owner-only: it can hold the staging QA passwords
  writeFileSync(ENV_FILE, content, { mode: 0o600 });

  const source = mainEnv ? `.env.example and ${mainEnv.file}` : '.env.example';
  console.log(
    `Wrote ${ENV_FILE} from ${source}: database ${database}, app on http://localhost:${port}`,
  );
}

if (reset && isMain) {
  throw new Error(
    "Refusing to reset the main checkout's database: db:reset only runs in a worktree.",
  );
}
if (!existsSync(ENV_FILE)) await writeWorktreeEnv();
loadEnvFiles();

// Before starting containers: refuse a database that is not local, is main's or has an unsafe name
const url = assertLocalDatabase(process.env.PRISMA_DATABASE_URL);
if (!isMain) assertNotMainDatabase(url, checkoutEnv(main).PRISMA_DATABASE_URL);
databaseName(url);

// Every checkout reaches the same containers (compose.yaml names the project). --no-recreate and
// --no-deps start them only when down: recreating one for a branch's compose.yaml would drop every
// other checkout's connections.
run('docker', 'compose', 'up', '-d', '--wait', '--no-recreate', 'db', 'storage');
run('docker', 'compose', 'run', '--rm', '--no-deps', 'storage-init');
run('prisma', 'generate');

// Imported once the Prisma client it uses is generated
const { prepareLocalDatabase } = await import('./local-database');
await prepareLocalDatabase({ drop: reset });

console.log(`\nReady. Run \`vp run dev\` and open ${process.env.BASE_URL}`);
