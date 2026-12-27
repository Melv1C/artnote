import { firstYear } from '@/lib/text/first-year';
import type { HallNotice } from '@/schemas/artwork/hall';

const UNITS_PER_CM = 1.5;
const TYPICAL = 165;
const LARGEST = { width: 560, height: 380 };
const UNDATED = 9999;
const NUMBER = String.raw`(\d+(?:[.,]\d+)?)`;
const PAIR = new RegExp(String.raw`${NUMBER}\s*(?:cm)?\s*[x×]\s*${NUMBER}`, 'iu');

/** From the oldest painting to the most recent, those without a year last. Ties go by title. */
export function oldestFirst<Notice extends Pick<HallNotice, 'title' | 'creationYear'>>(
  notices: readonly Notice[],
) {
  const yearOf = ({ creationYear }: Notice) => firstYear(creationYear) ?? UNDATED;

  return notices.toSorted((a, b) => yearOf(a) - yearOf(b) || a.title.localeCompare(b.title, 'fr'));
}

function sideOf(dimensions: string | null) {
  const pair = PAIR.exec(dimensions ?? '')?.slice(1) ?? [];
  const [a = 0, b = 0] = pair.map(cm => Number(cm.replace(',', '.')) * UNITS_PER_CM);

  return Math.sqrt(a * b) || TYPICAL;
}

/**
 * The size of a painting on the wall: the area its notice gives (« 68 x 40 cm »), else a medium one,
 * in the proportions of its image. What is too big for a wall is reduced.
 */
export function paintingSize({
  dimensions,
  image: { width, height },
}: {
  dimensions: string | null;
  image: Pick<HallNotice['image'], 'width' | 'height'>;
}) {
  const root = Math.sqrt(width === null || height === null ? 1.25 : width / height);
  const side = Math.min(sideOf(dimensions), LARGEST.width / root, LARGEST.height * root);

  return { width: side * root, height: side / root };
}

/** The dimensions as the cartel gives them. */
export const cartelDimensions = (dimensions: string | null) =>
  dimensions && /\d/u.test(dimensions) ? dimensions : 'Dimensions inconnues';
