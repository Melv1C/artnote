import type { Hall, Spot } from './plan';
import { walkingLens } from './stand';
import type { Visitor } from './visitor';
import { isFree, isHidden } from './way';

const PACE = 340;
const IN_SIGHT = 620;

type View = Parameters<typeof walkingLens>[0];

/** Which way the visitor walks, each from -1 to 1. */
export interface Move {
  forward: number;
  right: number;
}

interface Moment {
  move: Move;
  seconds: number;
}

const turnBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

const distanceBetween = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.ahead - b.ahead);
const yawTowards = (from: Spot, to: Spot) => Math.atan2(from.x - to.x, to.ahead - from.ahead);

function walkWith(hall: Hall, visitor: Visitor, { move, seconds }: Moment) {
  const { forward, right } = move;
  const { x, ahead, yaw, speed } = visitor;
  const pace = PACE / Math.max(1, Math.hypot(forward, right));
  const ease = 1 - Math.exp(-seconds * 11);
  const wantedX = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * pace;
  const wantedAhead = (right * Math.sin(yaw) + forward * Math.cos(yaw)) * pace;

  const eased = {
    x: speed.x + (wantedX - speed.x) * ease,
    ahead: speed.ahead + (wantedAhead - speed.ahead) * ease,
  };

  if (Math.hypot(eased.x, eased.ahead) < 2) {
    return speed.x === 0 && speed.ahead === 0 ? visitor : { ...visitor, speed: { x: 0, ahead: 0 } };
  }

  const aside = { x: x + eased.x * seconds, ahead };
  const from = isFree(hall, aside) ? aside : { x, ahead };
  const onward = { x: from.x, ahead: ahead + eased.ahead * seconds };

  return { ...visitor, ...(isFree(hall, onward) ? onward : from), speed: eased };
}

function followWay(visitor: Visitor, seconds: number) {
  const { way } = visitor;
  const [next] = way;

  const rest = way.reduce(
    (sum, spot, index) => sum + distanceBetween(spot, way[index - 1] ?? visitor),
    0,
  );

  const pace = Math.min(Math.max(rest * 2.4, 40), 620) * seconds;
  const part = pace / distanceBetween(visitor, next);

  return part < 1
    ? {
        ...visitor,
        x: visitor.x + (next.x - visitor.x) * part,
        ahead: visitor.ahead + (next.ahead - visitor.ahead) * part,
      }
    : { ...visitor, ...next, way: way.slice(1) };
}

function yawOnWay({ painting }: NonNullable<Visitor['facing']>, visitor: Visitor) {
  const { way } = visitor;
  const last = way.at(-1);

  if (!last || distanceBetween(visitor, last) < 220) {
    return painting.yaw;
  }

  return yawTowards(visitor, way.length > 1 ? way[0] : painting);
}

function turnHead(visitor: Visitor, seconds: number) {
  const { yaw, pitch, lens, wantedLens, facing } = visitor;
  const ease = 1 - Math.exp(-seconds * 3.6);
  const turn = facing ? turnBetween(yaw, yawOnWay(facing, visitor)) : 0;
  const tilt = facing ? facing.pitch - pitch : 0;
  const zoom = wantedLens - lens;

  return Math.max(Math.abs(turn), Math.abs(tilt), Math.abs(zoom)) < 1e-4
    ? visitor
    : { ...visitor, yaw: yaw + turn * ease, pitch: pitch + tilt * ease, lens: lens + zoom * ease };
}

/** The visitor a moment later: the same object when nothing has moved. */
export function step({ hall, view }: { hall: Hall; view: View }, visitor: Visitor, moment: Moment) {
  const { move, seconds } = moment;
  const isWalking = move.forward !== 0 || move.right !== 0;

  const steered = isWalking
    ? { ...visitor, way: [], facing: null, wantedLens: walkingLens(view) }
    : visitor;

  const moved =
    steered.way.length > 0 ? followWay(steered, seconds) : walkWith(hall, steered, moment);

  return turnHead(moved, seconds);
}

/** The id of the painting the visitor stands before: none while they are on their way. */
export function paintingInFront(hall: Hall, { way, facing, ...eyes }: Visitor) {
  if (way.length > 0) {
    return null;
  }

  if (facing) {
    return facing.painting.id;
  }

  const [closest] = hall.paintings
    .map(painting => {
      const distance = distanceBetween(eyes, painting);

      const out =
        Math.sin(painting.yaw) * (eyes.x - painting.x) -
        Math.cos(painting.yaw) * (eyes.ahead - painting.ahead);

      const aside = Math.abs(turnBetween(eyes.yaw, yawTowards(eyes, painting)));

      return { painting, distance, out, aside };
    })
    .filter(
      ({ painting, distance, out, aside }) =>
        distance < IN_SIGHT &&
        out > 30 &&
        aside < Math.max(0.2, Math.atan(painting.width / 2 / distance)) &&
        !isHidden(hall, eyes, painting),
    )
    .toSorted((a, b) => a.aside * 900 + a.distance * 0.25 - b.aside * 900 - b.distance * 0.25);

  return closest?.painting.id ?? null;
}
