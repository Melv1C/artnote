import { describe, expect, it } from 'vite-plus/test';
import { assertNotMainDatabase } from './assert-local-db';

const MAIN = 'postgresql://artnote:artnote@localhost:5432/artnote_main_1a2b3c';

describe('assertNotMainDatabase', () => {
  it("refuses main's database, however the local host is spelled", () => {
    expect(() => assertNotMainDatabase(MAIN, MAIN)).toThrow(/main checkout's database/);
    const other = 'postgresql://other:pw@127.0.0.1/artnote_main_1a2b3c?schema=public';
    expect(() => assertNotMainDatabase(other, MAIN)).toThrow(/main checkout's database/);
  });

  it('allows a database of its own, and any when main names none or an unreadable one', () => {
    const own = 'postgresql://artnote:artnote@localhost:5432/artnote_feat_x_4d5e6f';
    expect(() => assertNotMainDatabase(own, MAIN)).not.toThrow();
    expect(() => assertNotMainDatabase(own, undefined)).not.toThrow();
    expect(() => assertNotMainDatabase(own, 'not a url')).not.toThrow();
  });
});
