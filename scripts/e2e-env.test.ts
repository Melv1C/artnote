import { describe, expect, it } from 'vite-plus/test';

import { e2eEnv } from './e2e-env';

describe(e2eEnv, () => {
  it("gives the end-to-end run its own database and port beside the worktree's", () => {
    expect(
      e2eEnv({
        BASE_URL: 'http://localhost:3790',
        PRISMA_DATABASE_URL: 'postgresql://artnote:artnote@localhost:5432/artnote_feat_x',
      }),
    ).toStrictEqual({
      BASE_URL: 'http://localhost:13160',
      PRISMA_DATABASE_URL: 'postgresql://artnote:artnote@localhost:5432/artnote_feat_x_e2e',
    });
  });

  it('gives each worker a database and port of its own', () => {
    expect(
      e2eEnv(
        {
          BASE_URL: 'http://localhost:3790',
          PRISMA_DATABASE_URL: 'postgresql://artnote:artnote@localhost:5432/artnote_feat_x',
        },
        2,
      ),
    ).toStrictEqual({
      BASE_URL: 'http://localhost:13162',
      PRISMA_DATABASE_URL: 'postgresql://artnote:artnote@localhost:5432/artnote_feat_x_e2e2',
    });
  });

  it('falls back to port 3000 when BASE_URL names no port', () => {
    expect(
      e2eEnv({
        BASE_URL: 'http://localhost',
        PRISMA_DATABASE_URL: 'postgresql://ci:ci@localhost:5432/ci',
      }).BASE_URL,
    ).toBe('http://localhost:10000');
  });

  it('refuses a database that is not local', () => {
    expect(() =>
      e2eEnv({
        BASE_URL: 'http://localhost:3100',
        PRISMA_DATABASE_URL: 'postgresql://u:p@db.example.com:5432/artnote',
      }),
    ).toThrow(/localhost/u);
  });
});
