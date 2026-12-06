/** A detail's rectangle, in fractions (0–1) of its image's width and height. */
export interface DetailRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A detail a reader opened: the passage's image, its rectangle and the passage's words. */
export interface PaintingDetail {
  imageId: string;
  region: DetailRegion;
  text: string;
}

// Sums such as 0.7 + 0.3 may pass 1 by a rounding error
const EPSILON = 1e-9;

/** Reads `data-detail-region="x,y,w,h"`; null unless it is a rectangle inside the image. */
export function parseDetailRegion(value: string | null | undefined): DetailRegion | null {
  const numbers = value?.split(',').map(part => (part.trim() ? Number(part) : NaN)) ?? [];
  if (numbers.length !== 4 || !numbers.every(Number.isFinite)) return null;
  const [x, y, w, h] = numbers;
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1 + EPSILON || y + h > 1 + EPSILON) return null;
  return { x, y, w, h };
}

// A region keeps 4 decimals: a tenth of a pixel on a 1000-pixel image is plenty
const STEPS = 10_000;

/** The rectangle a writer drew from `start` to `end`, in fractions of the image, kept inside it. */
export function drawnRegion(
  start: { x: number; y: number },
  end: { x: number; y: number },
): DetailRegion {
  const step = (value: number) => Math.round(Math.min(Math.max(value, 0), 1) * STEPS);
  const [left, right] = [step(start.x), step(end.x)].sort((a, b) => a - b);
  const [top, bottom] = [step(start.y), step(end.y)].sort((a, b) => a - b);
  return {
    x: left / STEPS,
    y: top / STEPS,
    w: (right - left) / STEPS,
    h: (bottom - top) / STEPS,
  };
}

/** Writes `data-detail-region="x,y,w,h"`, which `parseDetailRegion` reads back. */
export const formatDetailRegion = ({ x, y, w, h }: DetailRegion) => [x, y, w, h].join(',');

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * The zoom that shows `region` whole and centred in `free`, the part of the screen the viewer's
 * controls leave free: a scale between 1 and `maxScale`, then the offset to apply after it.
 * `image` is where the image shows on the screen unzoomed.
 */
export function fitDetail(region: DetailRegion, image: Box, free: Box, maxScale: number) {
  const width = region.w * image.width;
  const height = region.h * image.height;
  const scale = Math.min(Math.max(Math.min(free.width / width, free.height / height), 1), maxScale);
  const centreX = image.left + region.x * image.width + width / 2;
  const centreY = image.top + region.y * image.height + height / 2;
  return {
    scale,
    x: free.left + free.width / 2 - centreX * scale,
    y: free.top + free.height / 2 - centreY * scale,
  };
}
