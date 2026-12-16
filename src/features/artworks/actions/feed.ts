import '@tanstack/react-start/server-only';
import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { feedXml } from '@/features/artworks/lib/feed';
import { prisma } from '@/lib/db/prisma';
import { env } from '@/lib/env/env';

import { artistOrder } from './artwork-query-shapes';

/** The `/feed.xml` body, listing the 20 most recently published notices. */
export async function buildFeed() {
  const notices = await prisma.artwork.findMany({
    where: publishedWhere,
    orderBy: { publishedAt: 'desc' },
    take: 20,
    select: {
      id: true,
      title: true,
      notice: true,
      publishedAt: true,
      artists: {
        select: { artist: { select: { firstName: true, lastName: true } } },
        orderBy: artistOrder,
      },
      images: {
        select: { isMain: true, image: { select: { url: true, size: true, mimeType: true } } },
        orderBy: { sortOrder: 'asc' },
      },
    },
  });

  return feedXml(
    env.BASE_URL,
    notices.flatMap(notice =>
      notice.publishedAt ? [Object.assign(notice, { publishedAt: notice.publishedAt })] : [],
    ),
  );
}
