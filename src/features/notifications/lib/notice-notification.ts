// What a notification says and when one is sent.
import { artistNames, mainImage } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';

/** A notice gets a publication date it did not have: publishing it notifies the subscribers. */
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
  const { artworkId, slug } = noticeParams(notice);
  return {
    title: 'Nouvelle notice',
    body: [notice.title, artistNames(notice.artists)].filter(Boolean).join('\n'),
    image: mainImage(notice.images)?.image.url,
    url: `/artworks/${artworkId}/${slug}?utm_source=push`,
  };
}

/** The push service reports the subscription expired or unsubscribed: delete it. */
export const isGoneSubscription = (statusCode: number | undefined) =>
  statusCode === 404 || statusCode === 410;
