import { createServerFn } from '@tanstack/react-start';

import { env } from './env/env';

/** Origin used to resolve absolute Open Graph URLs. Loaded once by the root route. */
export const getSiteUrl = createServerFn({ method: 'GET' }).handler(() => env.BASE_URL);

const absoluteUrl = (siteUrl: string, path: string) => new URL(path, siteUrl).toString();

interface OgImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export const ogImageMeta = (siteUrl: string, images: OgImage[]) =>
  images.flatMap(image => [
    { property: 'og:image', content: absoluteUrl(siteUrl, image.url) },
    ...((image.width ?? 0) > 0
      ? [{ property: 'og:image:width', content: String(image.width) }]
      : []),
    ...((image.height ?? 0) > 0
      ? [{ property: 'og:image:height', content: String(image.height) }]
      : []),
    ...(image.alt ? [{ property: 'og:image:alt', content: image.alt }] : []),
  ]);

export const pageMeta = (title: string, description: string) => [
  { title },
  { name: 'description', content: description },
  { property: 'og:title', content: title },
  { property: 'og:description', content: description },
];

/** The site's origin, from the root route's loader data, for a page's `head`. */
export function siteUrlOf(matches: { loaderData?: unknown }[]) {
  const root = matches[0]?.loaderData;

  return typeof root === 'object' &&
    root !== null &&
    'siteUrl' in root &&
    typeof root.siteUrl === 'string'
    ? root.siteUrl
    : '';
}
