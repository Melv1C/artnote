import { describe, expect, it } from 'vite-plus/test';

import { CARTEL, type HungPainting, planHall, type Spot } from './plan';
import { standBefore } from './stand';
import { ENTRANCE, findWay, isFree, isHidden, nearestFree } from './way';

const FRAME = 11;

const SIZES = [
  { dimensions: '32 x 24 cm', image: { width: 1824, height: 2314 } },
  { dimensions: null, image: { width: 1200, height: 630 } },
  { dimensions: '148 x 204,5 cm', image: { width: 3381, height: 2451 } },
  { dimensions: '300 x 900 cm', image: { width: 3000, height: 1000 } },
  { dimensions: '350 x 461 cm', image: { width: 1920, height: 1404 } },
];

const VIEWS = {
  phone: { width: 390, height: 844 },
  'phone on its side': { width: 844, height: 390 },
  computer: { width: 1280, height: 800 },
};

const notices = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `notice ${index}`,
    ...SIZES[index % SIZES.length],
  }));

const COUNTS = [0, 1, 2, 5, 6, 11, 16, 17, 25, 44, 120];

const reachOf = ({ at, width }: HungPainting) => [
  at - width / 2 - FRAME,
  at + width / 2 + CARTEL.gap + CARTEL.width,
];

const spotsOn = (from: Spot, way: readonly Spot[]) =>
  way.flatMap((corner, index) => {
    const { x, ahead } = way[index - 1] ?? from;

    return Array.from({ length: 51 }, (_, part) => ({
      x: x + ((corner.x - x) * part) / 50,
      ahead: ahead + ((corner.ahead - ahead) * part) / 50,
    }));
  });

describe(planHall, () => {
  it.each(COUNTS)('hangs each of %i notices once, in order', count => {
    const { paintings } = planHall(notices(count));

    expect(paintings.map(({ id }) => id)).toStrictEqual(notices(count).map(({ id }) => id));
  });

  it.each(COUNTS)('leaves %i paintings and their cartels clear of each other', count => {
    for (const { length, paintings } of planHall(notices(count)).walls) {
      const edges = [-length / 2, ...paintings.flatMap(painting => reachOf(painting)), length / 2];

      expect(edges).toStrictEqual(edges.toSorted((a, b) => a - b));
    }
  });
});

describe(standBefore, () => {
  it.each(COUNTS)('finds a free spot in front of each of %i paintings', count => {
    const hall = planHall(notices(count));

    for (const view of Object.values(VIEWS)) {
      for (const painting of hall.paintings) {
        const { spot } = standBefore(hall, painting, view);

        expect(isFree(hall, spot)).toBe(true);

        expect(isHidden(hall, spot, painting)).toBe(false);
      }
    }
  });

  it.each(Object.entries(VIEWS))('shows each painting whole on a %s', (_, view) => {
    const hall = planHall(notices(44));

    for (const painting of hall.paintings) {
      const { spot, pitch, lens } = standBefore(hall, painting, view);
      const distance = Math.hypot(spot.x - painting.x, spot.ahead - painting.ahead);
      const half = Math.tan(lens / 2);
      const [across, up] = [painting.width / 2 + FRAME, painting.height / 2 + FRAME];
      const lowest = Math.atan(up / distance) + pitch;
      const highest = Math.atan(up / distance) - pitch;
      const depth = distance * Math.cos(pitch) - up * Math.sin(Math.abs(pitch));

      expect(Math.tan(highest)).toBeLessThan(half);

      expect(Math.tan(lowest)).toBeLessThan(half * 0.6);

      expect(across / depth).toBeLessThan((half * view.width) / view.height);
    }
  });
});

describe(findWay, () => {
  it.each([1, 11, 44])('leads to each of %i paintings around the partitions and benches', count => {
    const hall = planHall(notices(count));
    let from = ENTRANCE;

    for (const painting of hall.paintings) {
      const { spot } = standBefore(hall, painting, VIEWS.computer);

      for (const start of [ENTRANCE, from]) {
        const way = findWay(hall, start, spot);

        expect(way.at(-1)).toStrictEqual(spot);

        expect(spotsOn(start, way).every(each => isFree(hall, each))).toBe(true);
      }

      from = spot;
    }
  });

  it('goes straight where nothing is in the way', () => {
    const hall = planHall(notices(11));
    const to = { x: 200, ahead: 300 };

    expect(findWay(hall, ENTRANCE, to)).toStrictEqual([to]);
  });

  it('goes around a partition', () => {
    const hall = planHall(notices(11));
    const [{ x, ahead }] = hall.partitions;

    expect(
      findWay(hall, { x, ahead: ahead - 200 }, { x, ahead: ahead + 200 }).length,
    ).toBeGreaterThan(1);
  });
});

describe(nearestFree, () => {
  it('moves a spot out of a bench, a partition or a wall', () => {
    const hall = planHall(notices(44));

    for (const spot of [...hall.benches, ...hall.partitions, { x: hall.width, ahead: -50 }]) {
      expect(isFree(hall, spot)).toBe(false);

      expect(isFree(hall, nearestFree(hall, spot))).toBe(true);
    }
  });
});
