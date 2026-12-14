import '@tanstack/react-start/server-only';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from './prisma';

/** The text columns each table can search, as Postgres names them. */
type SearchableColumns = {
  artist: 'firstName' | 'lastName' | 'biography';
  place: 'name' | 'address' | 'city' | 'country';
  artwork: 'title' | 'medium' | 'notice';
  term: 'label' | 'definition';
};

/** Columns that store the rich text editor's HTML: only the text between tags is searched. */
const htmlColumns = new Set(['biography', 'notice']);

/** A run of the editor's block tags, such as `</p><p>`: read as one space, like a line break. */
const blockTags = '(</?(p|h[1-6]|ul|ol|li|blockquote|pre|br|hr)( [^>]*)?/?>)+';

/**
 * Ids of the `table` rows where one of `columns` contains `text`, ignoring case and accents
 * (Postgres `unaccent`, which Prisma's `contains` cannot call). `undefined` without a text.
 */
export async function idsContaining<T extends keyof SearchableColumns>(
  table: T,
  columns: SearchableColumns[T][],
  text: string | undefined,
): Promise<string[] | undefined> {
  if (!text) return undefined;
  // `%`, `_` and `\` in the text are literal, as with Prisma's `contains`
  const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  const matches = columns.map(column => {
    const value = Prisma.raw(`"${column}"`);
    const searched = htmlColumns.has(column)
      ? Prisma.sql`regexp_replace(regexp_replace(${value}, ${blockTags}, ' ', 'g'), '<[^>]*>', '', 'g')`
      : value;
    return Prisma.sql`unaccent(${searched}) ILIKE unaccent(${pattern})`;
  });
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM ${Prisma.raw(`"${table}"`)} WHERE ${Prisma.join(matches, ' OR ')}`;
  return rows.map(row => row.id);
}
