// PROTOTYPE, throwaway: hangs every notice in one hall, and finds a way through it.
// 1.5 units is 1 cm (ROOM in lib/promenade/room-size.ts); x to the right, ahead from the door.
import { ROOM } from '@/features/exhibitions/lib/promenade/room-size';
import type { Image } from '@/schemas/image/image';

import snapshot from './notices.json';

export interface Notice {
  id: string;
  title: string;
  year: string | null;
  dimensions: string | null;
  text: string | null;
  legend: string | null;
  source: string | null;
  image: Image;
  place: { id: string; name: string; city: string | null; country: string | null } | null;
  artists: { artist: { id: string; firstName: string; lastName: string } }[];
}

export interface Spot {
  x: number;
  ahead: number;
}

/** A painting on a wall: `u` from the wall's middle, `yaw` the way to turn to face it. */
export interface Hung extends Spot {
  id: string;
  u: number;
  yaw: number;
  width: number;
  height: number;
}

export interface Wall extends Spot {
  yaw: number;
  length: number;
  /** The partition it is a side of */
  partition: number | null;
  hung: Hung[];
}

export interface Box extends Spot {
  width: number;
  depth: number;
}

export const PARTITION = { thick: 44, height: 430 } as const;

const MARGIN = 48;
const CELL = 40;
const TYPICAL = 165;

const firstYear = (notice: Notice) => Number(/\d{4}/u.exec(notice.year ?? '')?.[0] ?? 9999);

/** The site's notices, oldest painting first; more than there are, to see a fuller room. */
export function noticesFor(times: number) {
  const notices = (snapshot as Notice[]).toSorted((a, b) => firstYear(a) - firstYear(b));

  return notices.flatMap(notice =>
    Array.from({ length: times }, (_, copy) => ({
      ...notice,
      id: copy ? `${notice.id}~${copy}` : notice.id,
    })),
  );
}

/** Its real size where the notice gives one (« 68 x 40 cm »), in the proportions of its image. */
function sizeOf({ dimensions, image }: Notice) {
  const ratio = (image.width ?? 5) / (image.height ?? 4);
  const real = /([\d,.]+)\s*x\s*([\d,.]+)/u.exec(dimensions ?? '');
  const [a, b] = real ? [real[1], real[2]].map(cm => Number(cm.replace(',', '.')) * 1.5) : [];
  const side = a && b ? Math.sqrt(a * b) : TYPICAL;

  return { width: side * Math.sqrt(ratio), height: side / Math.sqrt(ratio) };
}

export function planHall(notices: readonly Notice[]) {
  const isBig = notices.length > 24;
  const columns = isBig ? [-480, 480] : [0];
  const rows = isBig ? Math.round(notices.length / 14) : 1;
  const perFace = isBig ? 2 : 1;
  const width = isBig ? 2500 : 1560;
  const inMiddle = rows * columns.length * 2 * perFace;
  const most = isBig ? 5 : 3;
  const atBack = (notices.length - inMiddle - most) % 2 === 0 ? most : most - 1;
  const perSide = (notices.length - inMiddle - atBack) / 2;
  const depth = Math.max(perSide * 400 + 200, rows * 800 + 900);
  const queue = [...notices];

  const wall = (place: Omit<Wall, 'hung'>, count: number) => {
    const pitch = place.length / count;
    const [right, ahead] = [Math.cos(place.yaw), Math.sin(place.yaw)];

    return {
      ...place,
      hung: queue.splice(0, count).map((notice, index) => {
        const u = (index - (count - 1) / 2) * pitch;

        return {
          id: notice.id,
          u,
          yaw: place.yaw,
          x: place.x + right * u,
          ahead: place.ahead + ahead * u,
          ...sizeOf(notice),
        };
      }),
    } satisfies Wall;
  };

  const outer = { partition: null };
  const walls: Wall[] = [
    wall({ x: -width / 2, ahead: depth / 2, yaw: Math.PI / 2, length: depth, ...outer }, perSide),
    wall({ x: 0, ahead: depth, yaw: 0, length: width, ...outer }, atBack),
    wall({ x: width / 2, ahead: depth / 2, yaw: -Math.PI / 2, length: depth, ...outer }, perSide),
    wall({ x: 0, ahead: 0, yaw: Math.PI, length: width, ...outer }, 0),
  ];

  const gap = depth / (rows + (isBig ? 0.5 : 1));
  const partitions: Box[] = [];
  const benches: Box[] = [];
  const length = isBig ? 820 : 460;

  for (let row = 1; row <= rows; row += 1) {
    const ahead = isBig ? gap * (row - 0.25) : gap;

    for (const x of columns) {
      const partition = partitions.length;
      const face = { x, length, partition };

      partitions.push({ x, ahead, width: length, depth: PARTITION.thick });

      walls.push(
        wall({ ...face, ahead: ahead - PARTITION.thick / 2, yaw: 0 }, perFace),
        wall({ ...face, ahead: ahead + PARTITION.thick / 2, yaw: Math.PI }, perFace),
      );

      benches.push({ x, ahead: ahead + gap / 2, width: 230, depth: 70 });
    }
  }

  const hung = walls.flatMap(each => each.hung);

  return { width, depth, walls, partitions, benches: benches.filter(b => b.ahead < depth - 250), hung };
}

export type Hall = ReturnType<typeof planHall>;

const reaches = ({ x, ahead, width, depth }: Box, by: number) => ({
  left: x - width / 2 - by,
  right: x + width / 2 + by,
  near: ahead - depth / 2 - by,
  far: ahead + depth / 2 + by,
});

export function isFree({ width, depth, partitions, benches }: Hall, { x, ahead }: Spot) {
  return (
    Math.abs(x) < width / 2 - MARGIN &&
    ahead > MARGIN &&
    ahead < depth - MARGIN &&
    ![...partitions, ...benches].some(box => {
      const { left, right, near, far } = reaches(box, MARGIN);

      return x > left && x < right && ahead > near && ahead < far;
    })
  );
}

/** Whether a partition stands between two spots. */
export function isHidden(boxes: readonly Box[], from: Spot, to: Spot) {
  return boxes.some(box => {
    const { left, right, near, far } = reaches(box, -2);
    let [start, end] = [0, 1];

    for (const [at, by, low, high] of [
      [from.x, to.x - from.x, left, right],
      [from.ahead, to.ahead - from.ahead, near, far],
    ]) {
      if (Math.abs(by) < 1e-6) {
        if (at < low || at > high) {
          return false;
        }
      } else {
        const [a, b] = [(low - at) / by, (high - at) / by];

        start = Math.max(start, Math.min(a, b));

        end = Math.min(end, Math.max(a, b));
      }
    }

    return start < end;
  });
}

function isClear(hall: Hall, from: Spot, to: Spot) {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.ahead - from.ahead) / 15);

  return Array.from({ length: steps }, (_, step) => (step + 1) / steps).every(part =>
    isFree(hall, {
      x: from.x + (to.x - from.x) * part,
      ahead: from.ahead + (to.ahead - from.ahead) * part,
    }),
  );
}

/** The free spot nearest to one that may be inside a wall or a bench. */
export function nearestFree(hall: Hall, spot: Spot) {
  for (let reach = 0; reach < 600; reach += 12) {
    for (let turn = 0; turn < 16; turn += 1) {
      const angle = (turn * Math.PI) / 8;
      const near = { x: spot.x + Math.cos(angle) * reach, ahead: spot.ahead + Math.sin(angle) * reach };

      if (isFree(hall, near)) {
        return near;
      }
    }
  }

  return spot;
}

/** The corners of a way around the partitions, `to` included. */
export function findWay(hall: Hall, from: Spot, wanted: Spot) {
  const to = nearestFree(hall, wanted);

  if (isClear(hall, from, to)) {
    return [to];
  }

  const cellOf = ({ x, ahead }: Spot) => [Math.round(x / CELL), Math.round(ahead / CELL)] as const;
  const spotOf = ([i, j]: readonly [number, number]) => ({ x: i * CELL, ahead: j * CELL });
  const start = cellOf(from);
  const came = new Map<string, readonly [number, number] | null>([[start.join(), null]]);
  const queue = [start];
  let last: readonly [number, number] | null = null;

  for (const cell of queue) {
    if (isClear(hall, spotOf(cell), to) && isFree(hall, spotOf(cell))) {
      last = cell;

      break;
    }

    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const next = [cell[0] + i, cell[1] + j] as const;

      if (!came.has(next.join()) && isFree(hall, spotOf(next))) {
        came.set(next.join(), cell);

        queue.push(next);
      }
    }
  }

  const cells: Spot[] = [to];

  while (last) {
    cells.unshift(spotOf(last));

    last = came.get(last.join()) ?? null;
  }

  const way: Spot[] = [];
  let at = from;
  let index = 0;

  while (index < cells.length) {
    let furthest = index;

    for (let ahead = cells.length - 1; ahead > index; ahead -= 1) {
      if (isClear(hall, at, cells[ahead])) {
        furthest = ahead;

        break;
      }
    }

    at = cells[furthest];

    way.push(at);

    index = furthest + 1;
  }

  return way;
}

export const START: Spot = { x: 0, ahead: 110 };
export const { eye: EYE, top: TOP } = ROOM;
