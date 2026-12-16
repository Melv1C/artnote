import { foldText } from '@/lib/text/fold';

/**
 * The words of a notice's URL, from its title: `Église Saint-Martin` → `eglise-saint-martin`.
 * The id in the URL decides which notice opens; the slug only makes the URL readable.
 */
export function noticeSlug(title: string) {
  const slug = foldText(title)
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-|-$/gu, '');

  return slug || 'notice';
}

/** The route params of a notice's public page. */
export const noticeParams = ({ id, title }: { id: string; title: string }) => ({
  artworkId: id,
  slug: noticeSlug(title),
});

/** The path of a notice's public page, for links made outside the router. */
export const noticePath = (notice: { id: string; title: string }) =>
  `/artworks/${notice.id}/${noticeSlug(notice.title)}`;
