import '@tanstack/react-start/server-only';
import { env } from '@/lib/env/env';
import { prisma } from '@/lib/db/prisma';
import { publishedWhere } from '../lib/artwork-status';
import { feedXml } from '../lib/feed';
import { artistOrder } from './artwork-query-shapes';

/** The `/feed.xml` body, listing the 20 most recently published notices. */
export async function buildFeed(): Promise<string> {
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
  // publishedWhere guarantees a publication date
  return feedXml(
    env.BASE_URL,
    notices.map(notice => ({ ...notice, publishedAt: notice.publishedAt! })),
  );
}
