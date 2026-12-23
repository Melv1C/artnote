import { describe, expect, it } from 'vite-plus/test';

import { cameraAt, planWalk } from './walk';

const WALL = 450;

const VIEWS = {
  phone: { width: 390, height: 844 },
  'small phone': { width: 375, height: 667 },
  'phone on its side': { width: 844, height: 390 },
  tablet: { width: 768, height: 1024 },
  computer: { width: 1280, height: 900 },
  'wide screen': { width: 2560, height: 1300 },
};

const image = (width: number, height: number) => ({
  id: 'image',
  url: 'https://example.com/a.jpg',
  alt: null,
  caption: null,
  size: null,
  mimeType: null,
  width,
  height,
});

const item = (id: string, picture: ReturnType<typeof image> | null, title: string | null = id) => ({
  id,
  title,
  text: '<p>Un texte.</p>',
  legend: null,
  source: null,
  image: picture,
  place: null,
  artists: [],
});

const landscape = (id: string) => item(id, image(3000, 1500));
const portrait = (id: string) => item(id, image(1000, 2400));
const text = (id: string) => item(id, null, null);

const exhibition = {
  startText: '<p>Une introduction.</p>',
  items: [
    landscape('a'),
    portrait('b'),
    text('c'),
    landscape('d'),
    text('e'),
    text('f'),
    portrait('g'),
  ],
};

describe(planWalk, () => {
  it('stops at the introduction, every item in order, then the conclusion', () => {
    const { stops } = planWalk(exhibition);

    expect(stops.map(({ id }) => id)).toStrictEqual([
      'introduction',
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
      'g',
      'conclusion',
    ]);

    const scrolls = stops.map(({ scroll }) => scroll);

    expect(scrolls).toStrictEqual(scrolls.toSorted((a, b) => a - b));
  });

  it('starts at the first item without an introduction', () => {
    expect(planWalk({ ...exhibition, startText: null }).stops[0].id).toBe('a');
  });

  it('hangs a text on the wall of the painting after it, and crosses the room after a painting', () => {
    const { stops } = planWalk(exhibition);

    expect(stops.map(({ side }) => side)).toStrictEqual([0, -1, 1, -1, -1, 1, 1, 1, 0]);
  });

  it('hangs a painting without image as a panel', () => {
    const { stops } = planWalk({ startText: null, items: [item('sans image', null)] });

    expect(stops[0].kind).toBe('panel');
  });

  it('leaves a gap between neighbours on a wall', () => {
    const { stops } = planWalk(exhibition);

    for (const side of [-1, 1]) {
      const wall = stops.filter(stop => stop.side === side);

      for (const [index, stop] of wall.slice(1).entries()) {
        const before = wall[index];

        expect(stop.z - before.z).toBeGreaterThan((stop.width + before.width) / 2);
      }
    }
  });
});

describe(cameraAt, () => {
  it.each(Object.entries(VIEWS))(
    'shows each stop whole and clear of the controls on a %s',
    (_, view) => {
      const walk = planWalk(exhibition);

      for (const stop of walk.stops) {
        const camera = cameraAt(walk, stop.scroll, view);

        const distance = Math.abs(
          [WALL + camera.x, stop.z - camera.z, WALL - camera.x][stop.side + 1],
        );

        expect(camera.stop?.id).toBe(stop.id);

        expect((stop.width * camera.lens) / distance).toBeLessThanOrEqual(view.width * 0.81);

        expect((stop.height * camera.lens) / distance).toBeLessThanOrEqual(view.height - 200);

        expect(Math.abs(camera.x)).toBeLessThan(WALL);
      }
    },
  );

  it('starts outside, in front of nothing, and ends at the conclusion', () => {
    const walk = planWalk(exhibition);
    const entrance = cameraAt(walk, 0, VIEWS.phone);

    expect(entrance.stop).toBeUndefined();

    expect(entrance.z).toBeLessThan(0);

    expect(cameraAt(walk, walk.length + 500, VIEWS.phone).stop?.id).toBe('conclusion');
  });

  it('stands closer to a short panel, at the same scroll', () => {
    const tall = planWalk(exhibition);
    const short = planWalk(exhibition, new Map([['c', 80]]));
    const [{ scroll }] = short.stops.slice(3);

    expect(tall.stops[3].scroll).toBe(scroll);

    expect(cameraAt(short, scroll, VIEWS.computer).x).toBeLessThan(
      cameraAt(tall, scroll, VIEWS.computer).x,
    );
  });
});
