import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { buildPlaceWhere } from '@/features/places/lib/place-filters';
import { MAP_NOTICES_SHOWN } from '@/features/places/lib/place-map';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { pageWindow, paginate } from '@/lib/db/pagination';
import { prisma } from '@/lib/db/prisma';
import { idsContaining, idsContainingWords } from '@/lib/db/text-search';
import { IdSchema } from '@/schemas/common';
import { PlaceFiltersSchema } from '@/schemas/place/filters';
import { MapPlaceSchema } from '@/schemas/place/map-place';
import { PlaceSchema, PlaceWithRelationsSchema } from '@/schemas/place/place';

export const fetchPlaces = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(PlaceFiltersSchema)
  .handler(async ({ data: filters }) => {
    const textIds = await Promise.all([
      idsContainingWords('place', ['name', 'address', 'city'], filters.search),
      idsContaining('place', ['city'], filters.city),
      idsContaining('place', ['country'], filters.country),
    ]);

    const where = buildPlaceWhere(filters, textIds);

    const [totalCount, places] = await Promise.all([
      prisma.place.count({ where }),
      prisma.place.findMany({
        where,
        include: { _count: { select: { artworks: true, exhibitionItems: true } } },
        orderBy: { createdAt: 'desc' },
        ...pageWindow(filters.page, filters.limit),
      }),
    ]);

    return {
      places: PlaceWithRelationsSchema.array().parse(
        places.map(place =>
          Object.assign(place, {
            noticeCount: place._count.artworks,
            exhibitionItemCount: place._count.exhibitionItems,
          }),
        ),
      ),
      pagination: paginate(filters.page, filters.limit, totalCount),
    };
  });

export const fetchPlace = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: placeId }) => {
    const place = await prisma.place.findUnique({ where: { id: placeId } });

    if (!place) {
      throw notFound();
    }

    return PlaceSchema.parse(place);
  });

/**
 * The places of the public map: those with at least one published notice, each
 * with its number of published notices and its first ones, newest first.
 */
export const fetchMapPlaces = createServerFn({ method: 'GET' }).handler(async () => {
  const places = await prisma.place.findMany({
    where: { artworks: { some: publishedWhere } },
    include: {
      _count: { select: { artworks: { where: publishedWhere } } },
      artworks: {
        where: publishedWhere,
        orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
        take: MAP_NOTICES_SHOWN,
        select: {
          id: true,
          title: true,
          images: {
            select: { image: true },
            orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }],
            take: 1,
          },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return MapPlaceSchema.array().parse(
    places.map(place =>
      Object.assign(place, {
        noticeCount: place._count.artworks,
        notices: place.artworks.map(notice =>
          Object.assign(notice, { image: notice.images[0]?.image ?? null }),
        ),
      }),
    ),
  );
});
