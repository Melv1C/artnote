import type { HallNotice } from '@/schemas/artwork/hall';

import { paintingSize } from './paintings';

/** A place on the floor: 1.5 units is 1 cm, `x` to the right and `ahead` from the entrance. */
export interface Spot {
  x: number;
  ahead: number;
}

interface Box extends Spot {
  width: number;
  depth: number;
}

export interface HungPainting extends Spot {
  id: string;
  /** How far right of its wall's middle */
  at: number;
  /** The way to turn, to the left and in radians, to face it */
  yaw: number;
  width: number;
  height: number;
}

interface WallPlace extends Spot {
  yaw: number;
  length: number;
}

type Hanging = Pick<HungPainting, 'id' | 'width' | 'height'>;

/** The cartel, to the right of its painting. */
export const CARTEL = { width: 65, gap: 26 };

const PARTITION_DEPTH = 44;
const BENCH = { width: 230, depth: 70 };

const SMALL = { columns: 1, onFace: 1, atBack: 3, width: 1560, face: 460, aisle: 550, between: 0 };

const LARGE = {
  columns: 2,
  onFace: 2,
  atBack: 5,
  width: 2700,
  face: 820,
  aisle: 460,
  between: 240,
};

const roomFor = ({ width }: Hanging) => Math.max(400, width + 240);

const lengthFor = (paintings: readonly Hanging[]) =>
  paintings.reduce((sum, painting) => sum + roomFor(painting), 0);

/** A place on a wall, `at` right of its middle and `out` from it. */
export function placeOnWall({ x, ahead, yaw }: Omit<WallPlace, 'length'>, at: number, out = 0) {
  return {
    x: x + Math.cos(yaw) * at + Math.sin(yaw) * out,
    ahead: ahead + Math.sin(yaw) * at - Math.cos(yaw) * out,
  } satisfies Spot;
}

function hangWall(place: WallPlace, hangings: readonly Hanging[]) {
  const spare = (place.length - lengthFor(hangings)) / Math.max(1, hangings.length);
  let end = -place.length / 2;

  const paintings = hangings.map(hanging => {
    const room = roomFor(hanging) + spare;
    const at = end + room / 2;

    end += room;

    return { ...hanging, at, yaw: place.yaw, ...placeOnWall(place, at) } satisfies HungPainting;
  });

  return { ...place, paintings };
}

function sharePaintings(hangings: readonly Hanging[]) {
  const count = hangings.length;
  const kind = count > 16 ? LARGE : SMALL;
  const { columns, onFace, atBack } = kind;
  const rows = count > 16 ? Math.round(count / 14) : Number(count > 5);
  const around = count - rows * columns * 2 * onFace;
  const back = around > atBack ? atBack - ((around - atBack) % 2) : around;
  const side = (around - back) / 2;

  const faces = Array.from({ length: rows * columns * 2 }, (_, face) => {
    const first = around + face * onFace;

    return hangings.slice(first, first + onFace);
  });

  return {
    kind,
    rows,
    left: hangings.slice(0, side),
    back: hangings.slice(side, side + back),
    right: hangings.slice(side + back, around),
    faces,
  };
}

function measure({ kind, rows, left, back, right, faces }: ReturnType<typeof sharePaintings>) {
  const { columns, aisle, between } = kind;
  const face = Math.max(kind.face, ...faces.map(paintings => lengthFor(paintings)));

  return {
    face,
    width: Math.max(
      kind.width,
      lengthFor(back),
      columns * face + (columns - 1) * between + aisle * 2,
    ),
    depth: Math.max(lengthFor(left) + 200, lengthFor(right) + 200, rows * 800 + 900),
  };
}

function placePartitions(
  { kind: { columns, between }, rows }: ReturnType<typeof sharePaintings>,
  { face, depth }: ReturnType<typeof measure>,
) {
  const gap = depth / (columns > 1 ? rows + 0.5 : rows + 1);
  const first = columns > 1 ? gap * 0.75 : gap;

  const partitions = Array.from({ length: rows * columns }, (_, index) => ({
    x: ((index % columns) - (columns - 1) / 2) * (face + between),
    ahead: first + gap * Math.floor(index / columns),
    width: face,
    depth: PARTITION_DEPTH,
  })) satisfies Box[];

  const benches = partitions
    .map(({ x, ahead }) => ({ ...BENCH, x, ahead: ahead + gap / 2 }))
    .filter(({ ahead }) => ahead < depth - 250) satisfies Box[];

  return { partitions, benches };
}

/**
 * The room for all the notices, grown to hold them: along its left wall, its back wall and its right
 * wall, then on the partitions, in the order they are given.
 */
export function planHall(
  notices: readonly (Pick<HallNotice, 'id' | 'dimensions'> & {
    image: Pick<HallNotice['image'], 'width' | 'height'>;
  })[],
) {
  const shares = sharePaintings(
    notices.map(notice => ({ id: notice.id, ...paintingSize(notice) })),
  );

  const size = measure(shares);
  const { width, depth } = size;
  const { partitions, benches } = placePartitions(shares, size);
  const side = { ahead: depth / 2, length: depth };

  const outer = [
    hangWall({ ...side, x: -width / 2, yaw: Math.PI / 2 }, shares.left),
    hangWall({ x: 0, ahead: depth, yaw: 0, length: width }, shares.back),
    hangWall({ ...side, x: width / 2, yaw: -Math.PI / 2 }, shares.right),
  ];

  const faces = partitions.flatMap(({ x, ahead, width: length }, index) =>
    [0, Math.PI].map((yaw, back) =>
      hangWall(
        { x, ahead: ahead - (Math.cos(yaw) * PARTITION_DEPTH) / 2, yaw, length },
        shares.faces[index * 2 + back],
      ),
    ),
  );

  const walls = [...outer, ...faces];

  return {
    width,
    depth,
    outer,
    faces,
    walls,
    partitions,
    benches,
    paintings: walls.flatMap(({ paintings }) => paintings),
  };
}

export type Hall = ReturnType<typeof planHall>;
