import '@tanstack/react-start/server-only';
import {
  type ArtworkFilters,
  buildArtworkOrderBy,
  buildArtworkWhere,
  sortByFirstArtist,
} from '@/features/artworks/lib/artwork-query';
import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/db/prisma';
import { idsMatching } from '@/lib/db/text-search';
import { searchWords } from '@/lib/text/search-words';

import { artistOrder } from './artwork-query-shapes';

/** Prisma `where` for the published notices matching the public list's filters. */
export async function noticesWhere(filters: Pick<ArtworkFilters, 'search' | 'place'>) {
  const words = await Promise.all(
    searchWords(filters.search).map(async word => {
      const [artworks, artists, places] = await Promise.all([
        idsMatching('artwork', ['title', 'medium', 'notice'], [word]),
        idsMatching('artist', ['firstName', 'lastName'], [word]),
        idsMatching('place', ['name', 'city'], [word]),
      ]);

      return { artworks, artists, places };
    }),
  );

  return buildArtworkWhere(filters, words);
}

/** Every notice of `where`, by id and title, in the public list's order. */
export async function rankNotices(
  where: Prisma.ArtworkWhereInput,
  filters: Pick<ArtworkFilters, 'sort' | 'order'>,
) {
  const ranked = await prisma.artwork.findMany({
    where,
    orderBy: buildArtworkOrderBy(filters),
    select: {
      id: true,
      title: true,
      artists: {
        select: { artist: { select: { firstName: true, lastName: true } } },
        orderBy: artistOrder,
        take: 1,
      },
    },
  });

  return filters.sort === 'artist' ? sortByFirstArtist(ranked, filters.order) : ranked;
}
