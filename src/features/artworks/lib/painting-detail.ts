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

const EPSILON = 1e-9;

/** Reads `data-detail-region="x,y,w,h"`; null unless it is a rectangle inside the image. */
export function parseDetailRegion(value: unknown) {
  const numbers =
    typeof value === 'string'
      ? value.split(',').map(part => (part.trim() ? Number(part) : Number.NaN))
      : [];

  if (numbers.length !== 4 || !numbers.every(number => Number.isFinite(number))) {
    return null;
  }

  const [x, y, w, h] = numbers;

  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1 + EPSILON || y + h > 1 + EPSILON) {
    return null;
  }

  return { x, y, w, h };
}

const STEPS = 10_000;

/** The rectangle a writer drew from `start` to `end`, in fractions of the image, kept inside it. */
export function drawnRegion(start: { x: number; y: number }, end: { x: number; y: number }) {
  const step = (value: number) => Math.round(Math.min(Math.max(value, 0), 1) * STEPS);
  const [left, right] = [step(start.x), step(end.x)].toSorted((a, b) => a - b);
  const [top, bottom] = [step(start.y), step(end.y)].toSorted((a, b) => a - b);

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

const AXES = {
  x: { start: 'left', size: 'width', span: 'w' },
  y: { start: 'top', size: 'height', span: 'h' },
} as const;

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
  {
    image,
    free,
    frame,
    maxScale,
  }: { image: Box; free: Box; frame: { width: number; height: number }; maxScale: number },
) {
  const width = region.w * image.width;
  const height = region.h * image.height;
  const scale = Math.min(Math.max(Math.min(free.width / width, free.height / height), 1), maxScale);

  const offset = (axis: keyof typeof AXES) => {
    const { start, size, span } = AXES[axis];
    const detailStart = image[start] + region[axis] * image[size];
    const detailSize = region[span] * image[size];
    const centred = free[start] + (free[size] - detailSize * scale) / 2 - detailStart * scale;

    const covering = clamp(
      centred,
      frame[size] - (image[start] + image[size]) * scale,
      -image[start] * scale,
    );

    return clamp(
      covering,
      free[start] - detailStart * scale,
      free[start] + free[size] - (detailStart + detailSize) * scale,
    );
  };

  return { scale, x: offset('x'), y: offset('y') };
}
