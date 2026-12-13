import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/seo';
import { artistFullName } from '@/features/artists/lib/artist-name';
import { artistNames, mainImage } from './artwork-display';
import { noticeSummary } from './notice-description';
import { noticeParams } from './notice-slug';

type FeedNotice = {
  id: string;
  title: string;
  notice: string | null;
  publishedAt: Date;
  artists: { artist: { firstName: string; lastName: string } }[];
  images: {
    isMain: boolean;
    image: { url: string; size: number | null; mimeType: string | null };
  }[];
};

const XML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};
const escapeXml = (text: string) => text.replace(/[&<>"]/g, char => XML_ENTITIES[char]!);
const tag = (name: string, text: string) => `<${name}>${escapeXml(text)}</${name}>`;

function itemXml(siteUrl: string, notice: FeedNotice): string {
  const { artworkId, slug } = noticeParams(notice);
  const image = mainImage(notice.images)?.image;
  return [
    '<item>',
    tag('title', notice.title),
    tag('link', new URL(`/artworks/${artworkId}/${slug}?utm_source=rss`, siteUrl).toString()),
    `<guid isPermaLink="false">${escapeXml(notice.id)}</guid>`,
    tag('pubDate', notice.publishedAt.toUTCString()),
    tag('description', noticeSummary(notice.title, notice.notice, artistNames(notice.artists))),
    ...notice.artists.map(({ artist }) => tag('category', artistFullName(artist))),
    ...(image?.mimeType
      ? [
          `<enclosure url="${escapeXml(new URL(image.url, siteUrl).toString())}" length="${image.size ?? 0}" type="${escapeXml(image.mimeType)}"/>`,
        ]
      : []),
    '</item>',
  ].join('');
}

/** The `/feed.xml` body: an RSS 2.0 channel of the given notices, newest first. */
export function feedXml(siteUrl: string, notices: FeedNotice[]): string {
  const channel = [
    tag('title', SITE_NAME),
    tag('link', new URL('/', siteUrl).toString()),
    tag('description', SITE_DESCRIPTION),
    tag('language', 'fr-BE'),
    ...(notices[0] ? [tag('lastBuildDate', notices[0].publishedAt.toUTCString())] : []),
    ...notices.map(notice => itemXml(siteUrl, notice)),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n${channel.join('\n')}\n</channel>\n</rss>\n`;
}
