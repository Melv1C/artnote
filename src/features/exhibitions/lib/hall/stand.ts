import { CARTEL, type Hall, type HungPainting, placeOnWall } from './plan';
import { isFree, isHidden } from './way';

const NEAREST = 120;
const FURTHEST = 600;
const DOWNWARD = -0.17;

/** The lens to walk with: how much is seen from top to bottom, in radians. */
export const walkingLens = ({ width, height }: { width: number; height: number }) =>
  ((width > height ? 56 : 70) * Math.PI) / 180;

/**
 * Where to stand to see a painting whole, with its cartel on a wide screen, looking slightly down so it clears the label. Where the
 * room is too narrow to step back enough, the lens opens wider instead.
 */
export function standBefore(
  hall: Hall,
  painting: HungPainting,
  view: { width: number; height: number },
) {
  const { width, height } = painting;
  const isWide = view.width > view.height;
  const across = isWide ? width + (CARTEL.gap + CARTEL.width + 14) * 2 : width * 1.4;
  const seen = Math.max(height * 2.15, (across * view.height) / view.width);
  const lens = walkingLens(view);

  const at = (distance: number) => placeOnWall(painting, 0, distance);

  const wished = Math.min(Math.max(seen / 2 / Math.tan(lens / 2), NEAREST), FURTHEST);

  const distances = Array.from(
    { length: (FURTHEST - NEAREST) / 10 + 1 },
    (_, step) => NEAREST + step * 10,
  )
    .toSorted((a, b) => Math.abs(a - wished) - Math.abs(b - wished))
    .filter(each => isFree(hall, at(each)) && !isHidden(hall, at(each), painting));

  const distance = distances.at(0) ?? NEAREST;

  return {
    spot: at(distance),
    pitch: DOWNWARD,
    lens: Math.max(lens, Math.atan(seen / 2 / distance) * 2),
  };
}
