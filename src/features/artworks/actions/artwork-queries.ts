import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { pageWindow, paginate } from '@/lib/db/pagination';
import { prisma } from '@/lib/db/prisma';
import { searchWords } from '@/lib/text/search-words';
import { idsMatching } from '@/lib/db/text-search';
import { ArtworkSchema, PublicArtworkDetailSchema, PublicArtworkSchema } from '@/schemas/artwork';
import { IdSchema, type ArtworkStatus } from '@/schemas/common';
import { authorSelect } from '@/schemas/user';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from '@/lib/zod';
import { ownedBy, publishedWhere } from '../lib/artwork-status';
import {
  ArtworkFiltersSchema,
  buildArtworkOrderBy,
  buildArtworkWhere,
  NOTICES_PAGE_SIZE,
  sortByFirstArtist,
  type SortOrder,
} from '../lib/artwork-search';

// A notice's first artist, the one the artist sort uses
export const artistOrder = {
  artist: { lastName: 'asc' },
} satisfies Prisma.ArtworkArtistOrderByWithRelationInput;

const artworkInclude = {
  place: true,
  artists: { include: { artist: true }, orderBy: artistOrder },
  // The writer's order, which the editor saves back; pages pick the main image (`mainImage`)
  images: { include: { image: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ArtworkInclude;

// Public reads expose only the writer's public profile, never the full user row
export const publicArtworkInclude = {
  ...artworkInclude,
  writer: { select: authorSelect },
} satisfies Prisma.ArtworkInclude;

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

/** Notices written by the current user, for the dashboard list. */
export const fetchMyArtworks = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async ({ context: { user } }) =>
    ArtworkSchema.array().parse(
      await prisma.artwork.findMany({
        where: ownedBy(user.id),
        include: artworkInclude,
        orderBy: { updatedAt: 'desc' },
      }),
    ),
  );

/** One of the current user's notices, for the editor. Other writers' notices are not found. */
export const fetchMyArtworkForEdit = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: artworkId, context: { user } }) => {
    const artwork = await prisma.artwork.findFirst({
      where: ownedBy(user.id, artworkId),
      include: artworkInclude,
    });
    if (!artwork) throw notFound();
    return ArtworkSchema.parse(artwork);
  });

/** The current user's notices by status, and their total public views. */
export const fetchMyArtworkStats = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async ({ context: { user } }) => {
    const [byStatus, { _sum }] = await Promise.all([
      prisma.artwork.groupBy({ by: ['status'], where: ownedBy(user.id), _count: true }),
      prisma.artwork.aggregate({ where: ownedBy(user.id), _sum: { viewCount: true } }),
    ]);
    const count = (status: ArtworkStatus) =>
      byStatus.find(group => group.status === status)?._count ?? 0;
    return {
      total: byStatus.reduce((sum, group) => sum + group._count, 0),
      published: count('PUBLISHED'),
      drafts: count('DRAFT'),
      views: _sum.viewCount ?? 0,
    };
  });

/** Published notices, all writers. */
export const fetchPublishedArtworkCount = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(() => prisma.artwork.count({ where: publishedWhere }));
