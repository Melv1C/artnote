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

/** This worktree's database, from its folder's slug (lowercase letters, digits and underscores). */
export const worktreeDatabaseName = (slug: string) =>
  `artnote_${slug}`.slice(0, POSTGRES_NAME_LIMIT);

/**
 * The end-to-end run's database beside `name` for one worker, recreated on every run. Worker 0's is
 * `<name>_e2e`; the others' are copies of it, `<name>_e2e<worker>`.
 */
export const e2eDatabaseName = (name: string, worker = 0) =>
  workerDatabaseName(
    `${name.slice(0, POSTGRES_NAME_LIMIT - E2E_SUFFIX.length - 1)}${E2E_SUFFIX}`,
    worker,
  );

/** One worker's copy of worker 0's end-to-end database `e2eName`. */
export const workerDatabaseName = (e2eName: string, worker: number) => `${e2eName}${worker || ''}`;

/** Only an end-to-end database is throwaway. */
export const isE2eDatabaseName = (name: string) => /^.+_e2e\d*$/.test(name);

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
