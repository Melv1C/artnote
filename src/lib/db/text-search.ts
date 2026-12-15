import '@tanstack/react-start/server-only';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from './prisma';
import { searchWords } from '../text/search-words';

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

/** The editor's HTML entities and the characters they stand for; `&amp;` last, so `&amp;lt;` reads `&lt;`. */
const entities = [
  ['&nbsp;', ' '],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&amp;', '&'],
];

/**
 * Ids of the `table` rows where one of `columns` contains `text` as a whole, ignoring case and
 * accents. `undefined` without a text.
 */
export async function idsContaining<T extends keyof SearchableColumns>(
  table: T,
  columns: SearchableColumns[T][],
  text: string | undefined,
): Promise<string[] | undefined> {
  return text ? idsMatching(table, columns, [text]) : undefined;
}

/**
 * Ids of the `table` rows where each word of `text` (`searchWords`) is in one of `columns`.
 * `undefined` without a word.
 */
export async function idsContainingWords<T extends keyof SearchableColumns>(
  table: T,
  columns: SearchableColumns[T][],
  text: string | undefined,
): Promise<string[] | undefined> {
  const words = searchWords(text);
  return words.length ? idsMatching(table, columns, words) : undefined;
}

/**
 * Ids of the `table` rows where each of `words` is in one of `columns`, ignoring case and accents
 * (Postgres `unaccent`, which Prisma's `contains` cannot call).
 */
export async function idsMatching<T extends keyof SearchableColumns>(
  table: T,
  columns: SearchableColumns[T][],
  words: string[],
): Promise<string[]> {
  const matches = words.map(word => {
    // `%`, `_` and `\` in the word are literal, as with Prisma's `contains`
    const pattern = `%${word.replace(/[\\%_]/g, '\\$&')}%`;
    const inColumns = columns.map(column => {
      const value = Prisma.raw(`"${column}"`);
      const searched = htmlColumns.has(column)
        ? entities.reduce(
            (text, [entity, character]) => Prisma.sql`replace(${text}, ${entity}, ${character})`,
            Prisma.sql`regexp_replace(regexp_replace(${value}, ${blockTags}, ' ', 'g'), '<[^>]*>', '', 'g')`,
          )
        : value;
      return Prisma.sql`unaccent(${searched}) ILIKE unaccent(${pattern})`;
    });
    return Prisma.sql`(${Prisma.join(inColumns, ' OR ')})`;
  });
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM ${Prisma.raw(`"${table}"`)} WHERE ${Prisma.join(matches, ' AND ')}`;
  return rows.map(row => row.id);
}
