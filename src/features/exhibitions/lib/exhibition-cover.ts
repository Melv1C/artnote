import type { Image } from '@/schemas/image/image';

/** How many item images the default cover shows. */
export const COVER_GRID_SIZE = 4;

/** The images of an exhibition's cover: its custom cover, else a grid of its first item images. */
export function exhibitionCover({
  cover,
  items,
}: {
  cover: Image | null;
  items: { image: Image | null }[];
}) {
  return cover ? [cover] : items.flatMap(({ image }) => image ?? []).slice(0, COVER_GRID_SIZE);
}
