import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import {
  buildArtworkOrderBy,
  buildArtworkWhere,
  sortByFirstArtist,
  sortByYear,
} from '@/features/artworks/lib/artwork-query';
import { ArtworkFiltersSchema, NOTICES_PAGE_SIZE } from '@/features/artworks/lib/artwork-search';
import type { SortOrder } from '@/features/artworks/lib/artwork-sort';
import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { pageWindow, paginate } from '@/lib/db/pagination';
import { prisma } from '@/lib/db/prisma';
import { idsMatching } from '@/lib/db/text-search';
import { searchWords } from '@/lib/text/search-words';
import { z } from '@/lib/zod';
import { PublicArtworkDetailSchema, PublicArtworkSchema } from '@/schemas/artwork/artwork';
import { IdSchema } from '@/schemas/common';

import { artistOrder, publicArtworkInclude } from './artwork-query-shapes';
import { readerArtwork } from './reader-artwork';

const artworkDetailInclude = {
  ...publicArtworkInclude,
  terms: { include: { term: true } },
} satisfies Prisma.ArtworkInclude;

/** One page of the published notices matching the public list's filters. */
export const fetchFilteredArtworks = createServerFn({ method: 'GET' })
  .validator(ArtworkFiltersSchema)
  .handler(async ({ data: filters }) => {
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

    const where = buildArtworkWhere(filters, words);
    const orderBy = buildArtworkOrderBy(filters);
    const window = pageWindow(filters.page, NOTICES_PAGE_SIZE);

    const [totalCount, found] = await Promise.all([
      prisma.artwork.count({ where }),
      filters.sort === 'artist' || filters.sort === 'year'
        ? findRankedPage({ where, orderBy }, { sort: filters.sort, order: filters.order }, window)
        : prisma.artwork.findMany({ where, include: publicArtworkInclude, orderBy, ...window }),
    ]);

    return {
      artworks: PublicArtworkSchema.array().parse(found),
      pagination: paginate(filters.page, NOTICES_PAGE_SIZE, totalCount),
    };
  });

async function findRankedPage(
  {
    where,
    orderBy,
  }: { where: Prisma.ArtworkWhereInput; orderBy: Prisma.ArtworkOrderByWithRelationInput[] },
  { sort, order }: { sort: 'artist' | 'year'; order: SortOrder },
  { skip, take }: ReturnType<typeof pageWindow>,
) {
  const ranked = await prisma.artwork.findMany({
    where,
    orderBy,
    select: {
      id: true,
      creationYear: true,
      artists: {
        select: { artist: { select: { firstName: true, lastName: true } } },
        orderBy: artistOrder,
        take: 1,
      },
    },
  });

  const sorted = sort === 'artist' ? sortByFirstArtist(ranked, order) : sortByYear(ranked, order);

  const ids = sorted.slice(skip, skip + take).map(({ id }) => id);

  const rows = await prisma.artwork.findMany({
    where: { id: { in: ids } },
    include: publicArtworkInclude,
  });

  const byId = new Map(rows.map(row => [row.id, row]));

  return ids.flatMap(id => byId.get(id) ?? []);
}

export const fetchLatestPublishedArtworks = createServerFn({ method: 'GET' })
  .validator(z.number().int().min(1).max(24))
  .handler(async ({ data: limit }) =>
    PublicArtworkSchema.array().parse(
      await prisma.artwork.findMany({
        where: publishedWhere,
        include: publicArtworkInclude,
        orderBy: { publishedAt: 'desc' },
        take: limit,
      }),
    ),
  );

/**
 * A published notice for its public page. Has no side effects: the router preloads it on hover;
 * the page records the view itself (`recordNoticeView`).
 */
export const fetchPublishedArtwork = createServerFn({ method: 'GET' })
  .validator(IdSchema)
  .handler(async ({ data: artworkId }) => {
    const artwork = await prisma.artwork.findFirst({
      where: { id: artworkId, ...publishedWhere },
      include: artworkDetailInclude,
    });

    if (!artwork) {
      throw notFound();
    }

    return readerArtwork(PublicArtworkDetailSchema.parse(artwork));
  });

/** Any notice, whatever its status, for the preview page. Admins only. */
export const fetchArtworkPreview = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: artworkId }) => {
    const artwork = await prisma.artwork.findUnique({
      where: { id: artworkId },
      include: artworkDetailInclude,
    });

    if (!artwork) {
      throw notFound();
    }

    return readerArtwork(PublicArtworkDetailSchema.parse(artwork));
  });

/** Published notices, all writers. */
export const fetchPublishedArtworkCount = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async () => prisma.artwork.count({ where: publishedWhere }));
