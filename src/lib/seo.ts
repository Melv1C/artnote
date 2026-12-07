import { createServerFn } from '@tanstack/react-start';
import { env } from './env';

export const SITE_NAME = 'ArtNote';

/** A page's `<title>`: "ArtNote - <page>". */
export const pageTitle = (page: string) => `${SITE_NAME} - ${page}`;

export const SITE_TITLE = pageTitle('La peinture dans tout son art');
export const SITE_DESCRIPTION =
  "(Re)découvrez l'histoire de la peinture à travers des notices scientifiques. Visitez les musées belges autrement grâce à cette plateforme accessible et didactique.";

export const DEFAULT_OG_IMAGE = {
  url: '/og-image.png',
  // No width or height: a notice whose image has no size would inherit them from the root route
  alt: SITE_TITLE,
};

/** Origin used to resolve absolute Open Graph URLs. Loaded once by the root route. */
export const getSiteUrl = createServerFn({ method: 'GET' }).handler(() => env.BASE_URL);

const absoluteUrl = (siteUrl: string, path: string) => new URL(path, siteUrl).toString();

type OgImage = { url: string; width?: number; height?: number; alt?: string };

export const ogImageMeta = (siteUrl: string, images: OgImage[]) =>
  images.flatMap(image => [
    { property: 'og:image', content: absoluteUrl(siteUrl, image.url) },
    ...(image.width ? [{ property: 'og:image:width', content: String(image.width) }] : []),
    ...(image.height ? [{ property: 'og:image:height', content: String(image.height) }] : []),
    ...(image.alt ? [{ property: 'og:image:alt', content: image.alt }] : []),
  ]);

export const pageMeta = (title: string, description: string) => [
  { title },
  { name: 'description', content: description },
  { property: 'og:title', content: title },
  { property: 'og:description', content: description },
];
