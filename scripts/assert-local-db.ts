const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function assertLocalDatabase(url: string | undefined): string {
  if (!url) throw new Error('PRISMA_DATABASE_URL is not set. Copy .env.example to .env first.');
  const { hostname } = new URL(url);
  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error(
      `Refusing to touch ${hostname}: local database scripts only run against localhost. ` +
        'Check PRISMA_DATABASE_URL in .env and .env.local.',
    );
  }
  return url;
}

/** Server and database a URL names, with every local host spelled the same. */
function databaseKey(url: string) {
  const { hostname, port, pathname } = new URL(url);
  const host = LOCAL_HOSTS.has(hostname) ? 'localhost' : hostname;
  return `${host}:${port || '5432'}${decodeURIComponent(pathname)}`;
}

/** A worktree never uses the main checkout's database, whatever set the URL. */
export function assertNotMainDatabase(url: string, mainUrl: string | undefined) {
  if (mainUrl && URL.canParse(mainUrl) && databaseKey(url) === databaseKey(mainUrl)) {
    throw new Error(
      `Refusing to use ${databaseKey(url)}, the main checkout's database, from a worktree. ` +
        'Unset PRISMA_DATABASE_URL in the shell, or delete .env and run `vp run worktree:setup`.',
    );
  }
}
