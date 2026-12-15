import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { pageWindow, paginate } from '@/lib/db/pagination';
import { prisma } from '@/lib/db/prisma';
import { searchWords } from '@/lib/text/search-words';
import { idsMatching } from '@/lib/db/text-search';
import { PublicArtworkDetailSchema, PublicArtworkSchema } from '@/schemas/artwork/artwork';
import { IdSchema } from '@/schemas/common';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from '@/lib/zod';
import { publishedWhere } from '../lib/artwork-status';
import { ArtworkFiltersSchema, NOTICES_PAGE_SIZE } from '../lib/artwork-search';
import { buildArtworkOrderBy, buildArtworkWhere, sortByFirstArtist } from '../lib/artwork-query';
import { type SortOrder } from '../lib/artwork-sort';
import { artistOrder, publicArtworkInclude } from './artwork-query-shapes';

// A notice's page also needs the terms it marks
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
      filters.sort === 'artist'
        ? findPageByArtist(where, orderBy, filters.order, window)
        : prisma.artwork.findMany({ where, include: publicArtworkInclude, orderBy, ...window }),
    ]);
    return {
      artworks: PublicArtworkSchema.array().parse(found),
      pagination: paginate(filters.page, NOTICES_PAGE_SIZE, totalCount),
    };
  });

/**
 * The database cannot sort by first artist with French collation: rank every match by its first
 * artist's name alone, then load the page's notices in full.
 */
async function findPageByArtist(
  where: Prisma.ArtworkWhereInput,
  orderBy: Prisma.ArtworkOrderByWithRelationInput[],
  order: SortOrder,
  { skip, take }: ReturnType<typeof pageWindow>,
) {
  const ranked = await prisma.artwork.findMany({
    where,
    orderBy,
    select: {
      id: true,
      artists: {
        select: { artist: { select: { firstName: true, lastName: true } } },
        orderBy: artistOrder,
        take: 1,
      },
    },
  });
  const ids = sortByFirstArtist(ranked, order)
    .slice(skip, skip + take)
    .map(({ id }) => id);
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
    if (!artwork) throw notFound();
    return PublicArtworkDetailSchema.parse(artwork);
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
    if (!artwork) throw notFound();
    return PublicArtworkDetailSchema.parse(artwork);
  });

/** Published notices, all writers. */
export const fetchPublishedArtworkCount = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(() => prisma.artwork.count({ where: publishedWhere }));
