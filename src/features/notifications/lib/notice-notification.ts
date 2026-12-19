import { artistNames, mainImage } from '@/features/artworks/lib/artwork-display';
import { noticePath } from '@/features/artworks/lib/notice-slug';

/** A first publication date, for a notice or an exhibition: publishing it notifies the subscribers. */
export const isNewPublication = (previous: Date | null, next: Date | null) =>
  previous === null && next !== null;

interface PublishedNotice {
  id: string;
  title: string;
  artists: { artist: { firstName: string; lastName: string } }[];
  images: { isMain: boolean; image: { url: string } }[];
}

/** The payload `public/sw.js` shows: the notice's title and artists, its main image, its page. */
export function noticeNotification(notice: PublishedNotice) {
  return {
    title: 'Nouvelle notice',
    body: [notice.title, artistNames(notice.artists)].filter(Boolean).join('\n'),
    image: mainImage(notice.images)?.image.url,
    url: `${noticePath(notice)}?utm_source=push`,
  };
}

interface PublishedExhibition {
  id: string;
  title: string;
  cover: { url: string } | null;
  /** Those with an image */
  items: { image: { url: string } | null }[];
}

/** The payload `public/sw.js` shows: the exhibition's title, the first image of its cover, its page. */
export function exhibitionNotification(exhibition: PublishedExhibition) {
  return {
    title: 'Nouvelle exposition',
    body: exhibition.title,
    image: (exhibition.cover ?? exhibition.items[0]?.image)?.url,
    url: `/expositions/${exhibition.id}?utm_source=push`,
  };
}

/** The push service reports the subscription expired or unsubscribed: delete it. */
export const isGoneSubscription = (statusCode: number | undefined) =>
  statusCode === 404 || statusCode === 410;
