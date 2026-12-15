export const SITE_NAME = 'ArtNote';

export const pageTitle = (page: string) => `${SITE_NAME} - ${page}`;

export const SITE_TITLE = pageTitle('La peinture dans tout son art');

export const SITE_DESCRIPTION =
  "(Re)découvrez l'histoire de la peinture à travers des notices scientifiques. Visitez les musées belges autrement grâce à cette plateforme accessible et didactique.";

export const DEFAULT_OG_IMAGE = {
  url: '/og-image.png',
  // No width or height: a notice whose image has no size would inherit them from the root route
  alt: SITE_TITLE,
};
