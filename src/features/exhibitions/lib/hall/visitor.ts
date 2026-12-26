import type { Hall, HungPainting, Spot } from './plan';
import { standBefore, walkingLens } from './stand';
import { ENTRANCE, findWay } from './way';

const STEEPEST = 0.9;

/** The room, and the size of the screen it is seen on. */
interface Sight {
  hall: Hall;
  view: Parameters<typeof walkingLens>[0];
}

/** Where the visitor stands and looks: `yaw` to the left, `pitch` up, both in radians. */
export interface Visitor extends Spot {
  yaw: number;
  pitch: number;
  /** How much they see from top to bottom, in radians, and how much they are about to */
  lens: number;
  wantedLens: number;
  /** How fast they walk with the keys */
  speed: Spot;
  /** The corners still to go through */
  way: readonly Spot[];
  /** The painting they go to or stand before, until they look or walk elsewhere */
  facing: { painting: HungPainting; pitch: number } | null;
}

/** A visitor at the entrance. */
export function enter({ view }: Pick<Sight, 'view'>) {
  const lens = walkingLens(view);

  const visitor: Visitor = {
    ...ENTRANCE,
    yaw: 0,
    pitch: 0,
    lens,
    wantedLens: lens,
    speed: { x: 0, ahead: 0 },
    way: [],
    facing: null,
  };

  return visitor;
}

/** Sends the visitor to a free spot on the floor. */
export const goTo = ({ hall, view }: Sight, visitor: Visitor, to: Spot) =>
  ({
    ...visitor,
    speed: { x: 0, ahead: 0 },
    way: findWay(hall, visitor, to),
    facing: null,
    wantedLens: walkingLens(view),
  }) satisfies Visitor;

/** Sends the visitor in front of a painting. */
export function goBefore(sight: Sight, visitor: Visitor, painting: HungPainting) {
  const { spot, pitch, lens } = standBefore(sight.hall, painting, sight.view);

  return {
    ...goTo(sight, visitor, spot),
    facing: { painting, pitch },
    wantedLens: lens,
  } satisfies Visitor;
}

/** Puts the visitor at once where they are going. */
export function arrive(visitor: Visitor) {
  const { way, facing, wantedLens: lens } = visitor;

  return {
    ...visitor,
    ...way.at(-1),
    ...(facing && { yaw: facing.painting.yaw, pitch: facing.pitch }),
    lens,
    way: [],
  } satisfies Visitor;
}

/** Turns the visitor's head. On their way to a painting, they turn back to it when they arrive. */
export const lookAround = (visitor: Visitor, { left, up }: { left: number; up: number }) => ({
  ...visitor,
  facing: visitor.way.length > 0 ? visitor.facing : null,
  yaw: visitor.yaw + left,
  pitch: Math.min(Math.max(visitor.pitch + up, -STEEPEST), STEEPEST),
});
