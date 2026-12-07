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

// `value` brought between `min` and `max`, or left as it is when no value can be
const clamp = (value: number, min: number, max: number) =>
  min > max ? value : Math.min(Math.max(value, min), max);

/**
 * The zoom that shows `region` whole in `free`, the part of the screen the viewer's controls
 * leave free: a scale between 1 and `maxScale`, then the offset to apply after it. The detail
 * is centred, unless that would show black around the painting where the painting can cover
 * `frame`, the screen. `image` is where the image shows on the screen unzoomed.
 */
export function fitDetail(
  region: DetailRegion,
  image: Box,
  free: Box,
  frame: { width: number; height: number },
  maxScale: number,
) {
  const width = region.w * image.width;
  const height = region.h * image.height;
  const scale = Math.min(Math.max(Math.min(free.width / width, free.height / height), 1), maxScale);
  // The offset on one axis, from where the image and the detail start and their sizes
  const offset = (
    start: number,
    size: number,
    detailStart: number,
    detailSize: number,
    freeStart: number,
    freeSize: number,
    frameSize: number,
  ) => {
    const centred = freeStart + (freeSize - detailSize * scale) / 2 - detailStart * scale;
    const covering = clamp(centred, frameSize - (start + size) * scale, -start * scale);
    return clamp(
      covering,
      freeStart - detailStart * scale,
      freeStart + freeSize - (detailStart + detailSize) * scale,
    );
  };
  return {
    scale,
    x: offset(
      image.left,
      image.width,
      image.left + region.x * image.width,
      width,
      free.left,
      free.width,
      frame.width,
    ),
    y: offset(
      image.top,
      image.height,
      image.top + region.y * image.height,
      height,
      free.top,
      free.height,
      frame.height,
    ),
  };
}
