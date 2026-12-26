import type { Hall, Spot } from './plan';

const MARGIN = 48;
const CELL = 40;

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

type Box = Hall['benches'][number];

type Cell = readonly [across: number, ahead: number];

/** Where the visit starts. */
export const ENTRANCE: Spot = { x: 0, ahead: 110 };

const cornersOf = ({ x, ahead, width, depth }: Box, margin: number) => ({
  left: x - width / 2 - margin,
  right: x + width / 2 + margin,
  near: ahead - depth / 2 - margin,
  far: ahead + depth / 2 + margin,
});

/** Whether the visitor can stand there: clear of the walls, the partitions and the benches. */
export function isFree({ width, depth, partitions, benches }: Hall, { x, ahead }: Spot) {
  const room = cornersOf({ x: 0, ahead: depth / 2, width, depth }, -MARGIN);

  return (
    x >= room.left &&
    x <= room.right &&
    ahead >= room.near &&
    ahead <= room.far &&
    ![...partitions, ...benches].some(box => {
      const { left, right, near, far } = cornersOf(box, MARGIN);

      return x > left && x < right && ahead > near && ahead < far;
    })
  );
}

function crosses(box: Box, margin: number, [from, to]: readonly [Spot, Spot]) {
  const { left, right, near, far } = cornersOf(box, margin);
  let [start, end] = [0, 1];

  for (const [at, by, low, high] of [
    [from.x, to.x - from.x, left, right],
    [from.ahead, to.ahead - from.ahead, near, far],
  ]) {
    if (by === 0) {
      if (at <= low || at >= high) {
        return false;
      }
    } else {
      const [a, b] = [(low - at) / by, (high - at) / by];

      start = Math.max(start, Math.min(a, b));

      end = Math.min(end, Math.max(a, b));
    }
  }

  return end - start > 1e-9;
}

/** Whether a partition stands between a visitor and a painting. */
export const isHidden = ({ partitions }: Hall, from: Spot, painting: Spot) =>
  partitions.some(partition => crosses(partition, -1, [from, painting]));

const isClear = (hall: Hall, from: Spot, to: Spot) =>
  isFree(hall, to) &&
  ![...hall.partitions, ...hall.benches].some(box => crosses(box, MARGIN, [from, to]));

/** The free spot nearest to one that may be in a wall or a bench. */
export function nearestFree(hall: Hall, spot: Spot) {
  const x = Math.min(Math.max(spot.x, MARGIN - hall.width / 2), hall.width / 2 - MARGIN);
  const ahead = Math.min(Math.max(spot.ahead, MARGIN), hall.depth - MARGIN);

  for (let reach = 0; reach < 600; reach += 12) {
    for (let turn = 0; turn < 16; turn += 1) {
      const angle = (turn * Math.PI) / 8;
      const near = { x: x + Math.cos(angle) * reach, ahead: ahead + Math.sin(angle) * reach };

      if (isFree(hall, near)) {
        return near;
      }
    }
  }

  return ENTRANCE;
}

const cellOf = ({ x, ahead }: Spot) =>
  [Math.round(x / CELL), Math.round(ahead / CELL)] satisfies Cell;

const spotOf = ([across, ahead]: Cell) => ({ x: across * CELL, ahead: ahead * CELL });

function searchCells(hall: Hall, from: Spot, to: Spot) {
  const start: Cell = cellOf(from);
  const cameFrom = new Map<string, Cell | null>([[start.join(','), null]]);
  const queue = [start];

  for (const cell of queue) {
    if (isFree(hall, spotOf(cell)) && isClear(hall, spotOf(cell), to)) {
      const cells: Spot[] = [];

      for (let at: Cell | null = cell; at; at = cameFrom.get(at.join(',')) ?? null) {
        cells.unshift(spotOf(at));
      }

      return cells;
    }

    for (const [across, ahead] of NEIGHBOURS) {
      const next: Cell = [cell[0] + across, cell[1] + ahead];

      if (!cameFrom.has(next.join(',')) && isFree(hall, spotOf(next))) {
        cameFrom.set(next.join(','), cell);

        queue.push(next);
      }
    }
  }

  return [];
}

/** The corners to go through to reach a free spot around the partitions and benches, it included. */
export function findWay(hall: Hall, from: Spot, to: Spot) {
  if (isClear(hall, from, to)) {
    return [to];
  }

  const cells = [...searchCells(hall, from, to), to];
  const way: Spot[] = [];

  while (cells.length > 0) {
    const at = way.at(-1) ?? from;

    const furthest = Math.max(
      0,
      cells.findLastIndex(cell => isClear(hall, at, cell)),
    );

    way.push(cells[furthest]);

    cells.splice(0, furthest + 1);
  }

  return way;
}
