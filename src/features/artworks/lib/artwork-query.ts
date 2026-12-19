import type { Prisma } from '@/generated/prisma/client';
import type { z } from '@/lib/zod';

import type { ArtworkFiltersSchema } from './artwork-search';
import type { SortOrder } from './artwork-sort';
import { publishedWhere } from './artwork-status';

export type ArtworkFilters = z.output<typeof ArtworkFiltersSchema>;

/** Ids of the rows one search word matches, from `idsMatching`. */
interface ArtworkSearchIds {
  /** Notices whose title, medium or text contains the word */
  artworks: string[];
  /** Artists whose first or last name contains it */
  artists: string[];
  /** Places whose name or city contains it */
  places: string[];
}

/**
 * Prisma `where` for published notices matching `filters`, given the rows each search word
 * matches: every word must match the notice, one of its artists or its place.
 */
export function buildArtworkWhere(
  { place }: Pick<ArtworkFilters, 'place'>,
  words: ArtworkSearchIds[],
) {
  return {
    ...publishedWhere,
    AND: [
      ...words.map(found => ({
        OR: [
          { id: { in: found.artworks } },
          { artists: { some: { artistId: { in: found.artists } } } },
          { placeId: { in: found.places } },
        ],
      })),
      ...(place ? [{ place: { name: { equals: place, mode: 'insensitive' as const } } }] : []),
    ],
  } satisfies Prisma.ArtworkWhereInput;
}

/**
 * Prisma `orderBy` for a sort. Sorting by artist happens after the query
 * (see `sortByFirstArtist`), so the database only orders by title. The id breaks the last ties,
 * so a notice never shows on two pages.
 */
export function buildArtworkOrderBy(filters: Pick<ArtworkFilters, 'sort' | 'order'>) {
  return [
    ...sortOrderBy(filters),
    { id: 'asc' },
  ] satisfies Prisma.ArtworkOrderByWithRelationInput[];
}

function sortOrderBy({ sort, order }: Pick<ArtworkFilters, 'sort' | 'order'>) {
  switch (sort) {
    case 'title':
    case 'artist': {
      return [
        { title: sort === 'title' ? order : 'asc' },
      ] satisfies Prisma.ArtworkOrderByWithRelationInput[];
    }
    case 'year': {
      return [
        { creationYear: order },
        { title: 'asc' },
      ] satisfies Prisma.ArtworkOrderByWithRelationInput[];
    }
    case 'published': {
      return [
        { publishedAt: order },
        { title: 'asc' },
      ] satisfies Prisma.ArtworkOrderByWithRelationInput[];
    }
    default: {
      const exhaustive: never = sort;

      return exhaustive;
    }
  }
}

interface WithArtists {
  artists: { artist: { firstName: string; lastName: string } }[];
}

/** Sort notices by the first artist's surname, then first name. Stable for ties. */
export function sortByFirstArtist<T extends WithArtists>(artworks: T[], order: SortOrder) {
  const name = (artwork: T) => {
    const first = artwork.artists.at(0)?.artist;

    return first ? [first.lastName, first.firstName].filter(Boolean).join(' ') : '';
  };

  const direction = order === 'desc' ? -1 : 1;

  return artworks.toSorted(
    (a, b) => direction * name(a).localeCompare(name(b), 'fr', { sensitivity: 'base' }),
  );
}
