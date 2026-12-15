import type { Prisma } from '@/generated/prisma/client';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { pageWindow, paginate } from '@/lib/db/pagination';
import { prisma } from '@/lib/db/prisma';
import { idsContainingWords } from '@/lib/db/text-search';
import { ArtistSchema, ArtistWithRelationsSchema } from '@/schemas/artist/artist';
import { ArtistFiltersSchema } from '@/schemas/artist/filters';
import { IdSchema } from '@/schemas/common';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

// Every writer's notices, drafts included: the dashboard shows only their titles
const artistInclude = {
  artworks: { select: { artwork: { select: { title: true } } } },
} satisfies Prisma.ArtistInclude;

export const fetchArtists = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(ArtistFiltersSchema)
  .handler(async ({ data: filters }) => {
    const ids = await idsContainingWords(
      'artist',
      ['firstName', 'lastName', 'biography'],
      filters.search,
    );
    const where: Prisma.ArtistWhereInput = ids ? { id: { in: ids } } : {};

    const [totalCount, artists] = await Promise.all([
      prisma.artist.count({ where }),
      prisma.artist.findMany({
        where,
        include: artistInclude,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        ...pageWindow(filters.page, filters.limit),
      }),
    ]);

    return {
      artists: ArtistWithRelationsSchema.array().parse(artists),
      pagination: paginate(filters.page, filters.limit, totalCount),
    };
  });

export const fetchArtist = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: artistId }) => {
    const artist = await prisma.artist.findUnique({ where: { id: artistId } });
    if (!artist) throw notFound();
    return ArtistSchema.parse(artist);
  });
