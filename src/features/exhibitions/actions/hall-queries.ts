import { createServerFn } from '@tanstack/react-start';

import { artistOrder } from '@/features/artworks/actions/artwork-query-shapes';
import { mainImage } from '@/features/artworks/lib/artwork-display';
import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { oldestFirst } from '@/features/exhibitions/lib/hall/paintings';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { HallNoticeSchema } from '@/schemas/artwork/hall';

/** Every published notice with an image, from the oldest painting to the most recent. Admins only. */
export const fetchHallNotices = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async () => {
    const notices = await prisma.artwork.findMany({
      where: { ...publishedWhere, images: { some: {} } },
      select: {
        id: true,
        title: true,
        creationYear: true,
        dimensions: true,
        artists: { include: { artist: true }, orderBy: artistOrder },
        images: { select: { isMain: true, image: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    return oldestFirst(
      HallNoticeSchema.array().parse(
        notices.map(notice => Object.assign(notice, { image: mainImage(notice.images)?.image })),
      ),
    );
  });
