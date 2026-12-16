import { artistFullName } from '@/features/artists/lib/artist-name';
import type { PublicArtwork } from '@/schemas/artwork/artwork';

import { mainImage } from './artwork-display';

type JsonLdNotice = Pick<PublicArtwork, 'title' | 'creationYear' | 'medium' | 'dimensions'> & {
  artists: { artist: { firstName: string; lastName: string } }[];
  images: { isMain: boolean; image: { url: string } }[];
  place: Pick<
    NonNullable<PublicArtwork['place']>,
    'name' | 'address' | 'city' | 'country' | 'latitude' | 'longitude'
  > | null;
};

/**
 * The painting of a notice as a schema.org `VisualArtwork`, for search engines: the text of its
 * `<script type="application/ld+json">`. Unknown facts are left out. Schema.org has no "can be seen
 * at", so the place goes in `contentLocation`. `<` is escaped so no text can close the script.
 */
export function visualArtworkJsonLd(notice: JsonLdNotice, url: string) {
  const { place } = notice;

  const data = {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: notice.title,
    url,
    creator:
      notice.artists.length > 0
        ? notice.artists.map(({ artist }) => ({ '@type': 'Person', name: artistFullName(artist) }))
        : undefined,
    dateCreated: notice.creationYear ?? undefined,
    artMedium: notice.medium ?? undefined,
    size: notice.dimensions ?? undefined,
    image: mainImage(notice.images)?.image.url,
    contentLocation: place
      ? {
          '@type': 'Place',
          name: place.name,
          address:
            place.address || place.city || place.country
              ? {
                  '@type': 'PostalAddress',
                  streetAddress: place.address ?? undefined,
                  addressLocality: place.city ?? undefined,
                  addressCountry: place.country ?? undefined,
                }
              : undefined,
          geo: { '@type': 'GeoCoordinates', latitude: place.latitude, longitude: place.longitude },
        }
      : undefined,
  };

  return JSON.stringify(data).replaceAll('<', String.raw`\u003c`);
}
