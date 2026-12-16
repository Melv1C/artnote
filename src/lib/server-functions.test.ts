import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

const PUBLIC_SERVER_FUNCTIONS = new Set([
  'fetchFilteredArtworks',
  'fetchLatestPublishedArtworks',
  'fetchPublishedArtwork',
  'fetchMapPlaces',
  'recordNoticeView',
  'getDashboardAccess',
  'getSiteUrl',
  'getUmamiWebsiteId',
  'fetchNoticesPublishedSince',
  'getPushPublicKey',
  'subscribeToNotices',
  'unsubscribeFromNotices',
]);

const GUARDS = ['requireAuth', 'dashboardAccessMiddleware', 'requirePermission('];

const SRC = join(import.meta.dirname, '..');

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) return entry.name === 'generated' ? [] : sourceFiles(path);

    return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.test.ts') ? [path] : [];
  });

interface ServerFn {
  name: string;
  file: string;
  builder: string;
  handlerParams: string;
  guard: string;
  isGuarded: boolean;
}

const files = sourceFiles(SRC).map(file => ({ file, source: readFileSync(file, 'utf8') }));

const serverFunctions: ServerFn[] = files.flatMap(({ file, source }) =>
  [...source.matchAll(/(?:export )?const (?<name>\w+) = createServerFn\(/g)].map(match => {
    const handlerAt = source.indexOf('.handler(', match.index);
    const builder = source.slice(match.index, handlerAt);
    const handlerParams = source.slice(handlerAt, source.indexOf('=>', handlerAt));
    const guard = /\.middleware\(\[\s*(?<guard>[\w(]+)/.exec(builder)?.groups?.guard ?? '';
    const isAlias = source.includes(`const ${guard} = requirePermission(`);
    const isGuarded = GUARDS.some(prefix => guard.startsWith(prefix)) || isAlias;

    return {
      name: match.groups?.name ?? '',
      file: relative(SRC, file),
      builder,
      handlerParams,
      guard,
      isGuarded,
    };
  }),
);

const createServerFnCalls = files.reduce(
  (count, { source }) => count + (source.match(/createServerFn\(/g)?.length ?? 0),
  0,
);

describe('server functions', () => {
  it('are all found', () => {
    expect(serverFunctions).toHaveLength(createServerFnCalls);
  });

  it.each(serverFunctions.filter(fn => !PUBLIC_SERVER_FUNCTIONS.has(fn.name)))(
    '$name ($file) has a guard middleware',
    ({ guard, isGuarded }) => {
      expect(isGuarded, guard).toBe(true);
    },
  );

  it.each(serverFunctions)(
    '$name ($file) reads input only by destructuring',
    ({ handlerParams }) => {
      expect(handlerParams).toMatch(/^\.handler\(\s*(?:async\s*)?\(\s*(?:\{|\))/);
    },
  );

  it.each(serverFunctions.filter(fn => /\bdata\b/.test(fn.handlerParams)))(
    '$name ($file) validates its input with a schema',
    ({ builder }) => {
      expect(builder).toMatch(/\.validator\(/);
      expect(builder).not.toMatch(/\.validator\(\s*\(/);
    },
  );

  it('lists only public functions that exist', () => {
    const names = new Set(serverFunctions.map(fn => fn.name));

    for (const name of PUBLIC_SERVER_FUNCTIONS) expect(names).toContain(name);
  });
});
