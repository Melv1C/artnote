import { describe, expect, it } from 'vite-plus/test';

import { planHall } from './plan';
import { paintingInFront, step } from './step';
import { arrive, enter, goBefore, goTo, lookAround } from './visitor';
import { ENTRANCE, isFree } from './way';

const VIEW = { width: 1280, height: 800 };
const STILL = { forward: 0, right: 0 };

const hall = planHall(
  Array.from({ length: 11 }, (_, index) => ({
    id: `notice ${index}`,
    dimensions: '80 x 60 cm',
    image: { width: 600, height: 800 },
  })),
);

const sight = { hall, view: VIEW };

const walk = (from: ReturnType<typeof enter>, move: typeof STILL, seconds: number) => {
  let visitor = from;
  const path = [visitor];

  for (let frame = 0; frame < seconds * 60; frame += 1) {
    visitor = step(sight, visitor, { move, seconds: 1 / 60 });

    path.push(visitor);
  }

  return path;
};

describe(enter, () => {
  it('starts at the entrance, in front of no painting', () => {
    const visitor = enter(sight);

    expect(visitor).toMatchObject(ENTRANCE);

    expect(paintingInFront(hall, visitor)).toBeNull();
  });
});

describe(step, () => {
  it.each(hall.paintings)('leads in front of $id, facing it', painting => {
    const last = walk(goBefore(sight, enter(sight), painting), STILL, 12).at(-1)!;
    const arrived = arrive(goBefore(sight, enter(sight), painting));

    expect(last.x).toBeCloseTo(arrived.x);
    expect(last.ahead).toBeCloseTo(arrived.ahead);
    expect(Math.cos(last.yaw - painting.yaw)).toBeCloseTo(1);
    expect(paintingInFront(hall, last)).toBe(painting.id);
  });

  it('names no painting on the way to another', () => {
    const path = walk(goBefore(sight, enter(sight), hall.paintings[4]), STILL, 12);
    const named = new Set(path.map(visitor => paintingInFront(hall, visitor)));

    expect([...named].filter(Boolean)).toStrictEqual([hall.paintings[4].id]);
  });

  it.each([
    { forward: 1, right: 0 },
    { forward: -1, right: 0 },
    { forward: 0, right: 1 },
    { forward: 0, right: -1 },
    { forward: 1, right: 1 },
  ])('never walks through a wall, a partition or a bench with %o', move => {
    for (let turn = 0; turn < 8; turn += 1) {
      const path = walk({ ...enter(sight), yaw: (turn * Math.PI) / 4 }, move, 15);

      expect(path.every(visitor => isFree(hall, visitor))).toBe(true);
    }
  });

  it('walks forward the way the visitor looks, and steps to each side', () => {
    const facingLeft = { ...enter(sight), yaw: Math.PI / 2 };

    expect(walk(facingLeft, { forward: 1, right: 0 }, 1).at(-1)!.x).toBeLessThan(-100);

    expect(walk(facingLeft, { forward: 0, right: 1 }, 1).at(-1)!.ahead).toBeGreaterThan(200);
  });

  it('gives up its way as soon as the visitor walks', () => {
    const away = walk(
      goTo(sight, enter(sight), { x: 0, ahead: 600 }),
      { forward: -1, right: 0 },
      1,
    );

    expect(away.at(-1)!.ahead).toBeLessThan(ENTRANCE.ahead);
  });

  it('is the same visitor once nothing moves', () => {
    const last = walk(goTo(sight, enter(sight), { x: 100, ahead: 400 }), STILL, 5).at(-1)!;

    expect(step(sight, last, { move: STILL, seconds: 1 / 60 })).toBe(last);
  });
});

describe(lookAround, () => {
  it('lets go of the painting, without looking over backwards', () => {
    const visitor = arrive(goBefore(sight, enter(sight), hall.paintings[0]));
    const away = lookAround(visitor, { left: Math.PI, up: 9 });

    expect(paintingInFront(hall, away)).toBeNull();

    expect(away.pitch).toBeLessThan(Math.PI / 2);

    expect(step(sight, away, { move: STILL, seconds: 1 / 60 }).yaw).toBe(away.yaw);
  });
});
