import { artistFullName } from '@/features/artists/lib/artist-name';
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

import { artistNames, mainImage } from './artwork-display';
import { noticeSummary } from './notice-description';
import { noticePath } from './notice-slug';

interface FeedNotice {
  id: string;
  title: string;
  notice: string | null;
  publishedAt: Date;
  artists: { artist: { firstName: string; lastName: string } }[];
  images: {
    isMain: boolean;
    image: { url: string; size: number | null; mimeType: string | null };
  }[];
}

const XML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

const escapeXml = (text: string) => text.replaceAll(/[&<>"]/gu, char => XML_ENTITIES[char]);
const tag = (name: string, text: string) => `<${name}>${escapeXml(text)}</${name}>`;

function itemXml(siteUrl: string, notice: FeedNotice) {
  const image = mainImage(notice.images)?.image;

  return [
    '<item>',
    tag('title', notice.title),
    tag('link', new URL(`${noticePath(notice)}?utm_source=rss`, siteUrl).toString()),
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
export function feedXml(siteUrl: string, notices: FeedNotice[]) {
  const channel = [
    tag('title', SITE_NAME),
    tag('link', new URL('/', siteUrl).toString()),
    tag('description', SITE_DESCRIPTION),
    tag('language', 'fr-BE'),
    ...notices.slice(0, 1).map(latest => tag('lastBuildDate', latest.publishedAt.toUTCString())),
    ...notices.map(notice => itemXml(siteUrl, notice)),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n${channel.join('\n')}\n</channel>\n</rss>\n`;
}
