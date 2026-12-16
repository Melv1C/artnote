import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { basename, join, resolve as resolvePath } from 'node:path';

import { parse } from 'dotenv';

import { assertLocalDatabase } from './assert-local-db';
import { databaseName, withDatabase, worktreeDatabaseName } from './database-names';
import { loadEnvFiles } from './env-files';
import { buildWorktreeEnv } from './worktree-env';

const ENV_FILE = '.env';
const FIRST_DEV_PORT = 3100;
const DEV_PORT_RANGE = 900;

const reset = process.argv.includes('--reset');

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { stdio: 'inherit' });

const read = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

function worktreeSlug() {
  return basename(read('git', 'rev-parse', '--show-toplevel').trim())
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '_')
    .replaceAll(/^_|_$/gu, '');
}

async function isPortFree(port: number) {
  const server = createServer().listen(port);

  try {
    await once(server, 'listening');
  } catch {
    return false;
  }

  server.close();

  await once(server, 'close');

  return true;
}

async function pickDevPort(slug: string) {
  const offset = Array.from(slug, char => char.codePointAt(0) ?? 0).reduce(
    (hash, code) => (hash * 31 + code) % 2 ** 32,
    0,
  );

  for (let i = 0; i < DEV_PORT_RANGE; i += 1) {
    const port = FIRST_DEV_PORT + ((offset + i) % DEV_PORT_RANGE);

    if (await isPortFree(port)) {
      return port;
    }
  }

  throw new Error(
    `No free port between ${FIRST_DEV_PORT} and ${FIRST_DEV_PORT + DEV_PORT_RANGE - 1}.`,
  );
}

function readMainEnv() {
  const main = /^worktree (?<path>.+)$/mu.exec(read('git', 'worktree', 'list', '--porcelain'))
    ?.groups?.path;

  if (!main || resolvePath(main) === resolvePath('.')) {
    return null;
  }

  const file = join(main, ENV_FILE);

  return existsSync(file) ? { file, content: readFileSync(file, 'utf8') } : null;
}

async function writeWorktreeEnv() {
  const slug = worktreeSlug();
  const database = worktreeDatabaseName(slug);

  const port = await pickDevPort(slug);

  const mainEnv = readMainEnv();
  const fromMain = parse(mainEnv?.content ?? '');

  const example = readFileSync('.env.example', 'utf8');

  const content = buildWorktreeEnv(example, mainEnv?.content ?? null, {
    BASE_URL: `http://localhost:${port}`,
    PRISMA_DATABASE_URL: withDatabase(parse(example).PRISMA_DATABASE_URL ?? '', database),
    ...(!fromMain.BETTER_AUTH_SECRET && {
      BETTER_AUTH_SECRET: randomBytes(32).toString('base64url'),
    }),
    ...(!fromMain.CRON_SECRET && { CRON_SECRET: randomBytes(24).toString('base64url') }),
  });

  // WARNING: owner-only: the file can hold the staging QA passwords
  writeFileSync(ENV_FILE, content, { mode: 0o600 });

  const source = mainEnv ? `.env.example and ${mainEnv.file}` : '.env.example';

  console.log(
    `Wrote ${ENV_FILE} from ${source}: database ${database}, app on http://localhost:${port}`,
  );
}

if (!existsSync(ENV_FILE)) {
  await writeWorktreeEnv();
}

loadEnvFiles();

databaseName(assertLocalDatabase(process.env.PRISMA_DATABASE_URL));

run('docker', 'compose', 'up', '-d', '--wait', 'db', 'storage');

run('docker', 'compose', 'run', '--rm', 'storage-init');

run('prisma', 'generate');

// WARNING: import only after the Prisma client is generated
const { prepareLocalDatabase } = await import('./local-database');

await prepareLocalDatabase({ drop: reset });

console.log(`\nReady. Run \`vp run dev\` and open ${process.env.BASE_URL}`);
