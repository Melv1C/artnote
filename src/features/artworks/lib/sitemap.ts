import { noticePath } from './notice-slug';

const PUBLIC_PAGES = ['/', '/artworks', '/carte', '/about', '/confidentialite'];

interface SitemapEntry {
  id: string;
  updatedAt: Date;
}

/** The `/sitemap.xml` body: the public pages, then each published notice and exhibition with when it last changed. */
export function sitemapXml(
  siteUrl: string,
  notices: (SitemapEntry & { title: string })[],
  exhibitions: SitemapEntry[],
) {
  const url = (path: string) => new URL(path, siteUrl).toString();

  const entry = (path: string, updatedAt: Date) =>
    `<url><loc>${url(path)}</loc><lastmod>${updatedAt.toISOString()}</lastmod></url>`;

  const publicPages = exhibitions.length > 0 ? [...PUBLIC_PAGES, '/expositions'] : PUBLIC_PAGES;

  const urls = [
    ...publicPages.map(path => `<url><loc>${url(path)}</loc></url>`),
    ...notices.map(notice => entry(noticePath(notice), notice.updatedAt)),
    ...exhibitions.map(({ id, updatedAt }) => entry(`/expositions/${id}`, updatedAt)),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
