import '@tanstack/react-start/server-only';
import { env } from '@/lib/env/env';
import { prisma } from '@/lib/db/prisma';
import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { sitemapXml } from '@/features/artworks/lib/sitemap';

/** The `/sitemap.xml` body, listing every published notice. */
export async function buildSitemap() {
  const notices = await prisma.artwork.findMany({
    where: publishedWhere,
    select: { id: true, title: true, updatedAt: true },
  });

  return sitemapXml(env.BASE_URL, notices);
}
