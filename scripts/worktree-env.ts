import { createHash } from 'node:crypto';
import { parse } from 'dotenv';

/**
 * A worktree's `.env`, in three layers: `.env.example` (every variable the code expects, with its
 * comments), then the main checkout's `.env` (Melvyn's own values, such as the staging QA
 * accounts), then the worktree's own values (its database and port). A later layer wins.
 */
export function buildWorktreeEnv(
  example: string,
  mainEnv: string | null,
  worktreeValues: Record<string, string>,
) {
  let content = example;
  const added: string[] = [];
  for (const [key, value] of Object.entries(parse(mainEnv ?? ''))) {
    if (hasLine(content, key)) content = setLine(content, key, value);
    else added.push(line(key, value));
  }
  if (added.length > 0) {
    content = `${content.trimEnd()}\n\n# From the main checkout's .env\n${added.join('\n')}\n`;
  }
  for (const [key, value] of Object.entries(worktreeValues)) content = setLine(content, key, value);
  return content;
}

const line = (key: string, value: string) => `${key}="${value}"`;
const linePattern = (key: string) => new RegExp(`^${key}=.*$`, 'm');
const hasLine = (content: string, key: string) => linePattern(key).test(content);

function setLine(content: string, key: string, value: string) {
  return hasLine(content, key)
    ? content.replace(linePattern(key), () => line(key, value))
    : `${content.trimEnd()}\n${line(key, value)}\n`;
}

const POSTGRES_NAME_LIMIT = 63;
const E2E_SUFFIX = '_e2e';

const HASH_LENGTH = 6;

/** A short hash of a checkout's real path, which no other live checkout shares. */
export const pathHash = (path: string) =>
  createHash('sha256').update(path).digest('hex').slice(0, HASH_LENGTH);

/**
 * This worktree's database: its branch's slug (lowercase letters, digits and underscores) and a
 * hash of its path, short enough for its `_e2e` copy to keep the hash within Postgres' limit.
 */
export function worktreeDatabaseName(slug: string, path: string) {
  const limit = POSTGRES_NAME_LIMIT - E2E_SUFFIX.length - HASH_LENGTH - 1;
  return `${`artnote_${slug}`.slice(0, limit)}_${pathHash(path)}`;
}

/** The path hash in a name worktreeDatabaseName gave, or its `_e2e` copy; null for any other. */
export const databasePathHash = (name: string) =>
  name.match(/^artnote_[a-z0-9_]+_([0-9a-f]{6})(?:_e2e)?$/)?.[1] ?? null;

/** The end-to-end run's database beside `name`, recreated on every run. */
export const e2eDatabaseName = (name: string) =>
  `${name.slice(0, POSTGRES_NAME_LIMIT - E2E_SUFFIX.length)}${E2E_SUFFIX}`;

/** Only an end-to-end database is throwaway. */
export const isE2eDatabaseName = (name: string) =>
  name.length > E2E_SUFFIX.length && name.endsWith(E2E_SUFFIX);

/** `url` with its database replaced by `name`: same server, login and options. */
export function withDatabase(url: string, name: string) {
  const database = new URL(url);
  database.pathname = `/${name}`;
  return database.toString();
}

/** The database a URL names. Scripts quote it into SQL, so it must match [a-z0-9_]+. */
export function databaseName(url: string) {
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/^[a-z0-9_]+$/.test(name)) {
    throw new Error(`Database name "${name}" must be lowercase letters, digits and underscores.`);
  }
  return name;
}
