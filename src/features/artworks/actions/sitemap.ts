import '@tanstack/react-start/server-only';
import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { sitemapXml } from '@/features/artworks/lib/sitemap';
import { prisma } from '@/lib/db/prisma';
import { env } from '@/lib/env/env';

/** The `/sitemap.xml` body, listing every published notice and exhibition. */
export async function buildSitemap() {
  const [notices, exhibitions] = await Promise.all([
    prisma.artwork.findMany({
      where: publishedWhere,
      select: { id: true, title: true, updatedAt: true },
    }),
    prisma.exhibition.findMany({
      where: { status: 'PUBLISHED' },
      select: { id: true, updatedAt: true },
    }),
  ]);

  return sitemapXml(env.BASE_URL, notices, exhibitions);
}
