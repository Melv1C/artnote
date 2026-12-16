import '@tanstack/react-start/server-only';
import { Prisma } from '@/generated/prisma/client';
import { searchWords } from '@/lib/text/search-words';

import { prisma } from './prisma';

/** The text columns each table can search, as Postgres names them. */
interface SearchableColumns {
  artist: 'firstName' | 'lastName' | 'biography';
  place: 'name' | 'address' | 'city' | 'country';
  artwork: 'title' | 'medium' | 'notice';
  term: 'label' | 'definition';
}

const htmlColumns = new Set(['biography', 'notice']);

const blockTags = '(</?(p|h[1-6]|ul|ol|li|blockquote|pre|br|hr)( [^>]*)?/?>)+';

// WARNING: `&amp;` must stay last, so `&amp;lt;` reads `&lt;`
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
) {
  return text ? idsMatching(table, columns, [text]) : undefined;
}

const htmlText = (value: Prisma.Sql) => {
  let text = Prisma.sql`regexp_replace(regexp_replace(${value}, ${blockTags}, ' ', 'g'), '<[^>]*>', '', 'g')`;

  for (const [entity, character] of entities) {
    text = Prisma.sql`replace(${text}, ${entity}, ${character})`;
  }

  return text;
};

/**
 * Ids of the `table` rows where each word of `text` (`searchWords`) is in one of `columns`.
 * `undefined` without a word.
 */
export async function idsContainingWords<T extends keyof SearchableColumns>(
  table: T,
  columns: SearchableColumns[T][],
  text: string | undefined,
) {
  const words = searchWords(text);

  return words.length > 0 ? idsMatching(table, columns, words) : undefined;
}

/**
 * Ids of the `table` rows where each of `words` is in one of `columns`, ignoring case and accents
 * (Postgres `unaccent`, which Prisma's `contains` cannot call).
 */
export async function idsMatching<T extends keyof SearchableColumns>(
  table: T,
  columns: SearchableColumns[T][],
  words: string[],
) {
  const matches = words.map(word => {
    const pattern = `%${word.replaceAll(/[\\%_]/gu, String.raw`\$&`)}%`;

    const inColumns = columns.map(column => {
      const value = Prisma.raw(`"${column}"`);

      const searched = htmlColumns.has(column) ? htmlText(value) : value;

      return Prisma.sql`unaccent(${searched}) ILIKE unaccent(${pattern})`;
    });

    return Prisma.sql`(${Prisma.join(inColumns, ' OR ')})`;
  });

  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM ${Prisma.raw(`"${table}"`)} WHERE ${Prisma.join(matches, ' AND ')}`;

  return rows.map(row => row.id);
}
