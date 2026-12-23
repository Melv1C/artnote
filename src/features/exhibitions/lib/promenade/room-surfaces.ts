import { ROOM } from './room-size';
import type { Stop, Walk } from './walk';

type Vector = readonly [number, number, number];

/** How a surface is painted, by its number in the fragment shader. */
export const PAINT = {
  flat: 0,
  wall: 1,
  floor: 2,
  ceiling: 3,
  image: 4,
  glow: 5,
  shadow: 6,
  text: 7,
  face: 8,
  front: 9,
} as const;

export interface Surface {
  paint: (typeof PAINT)[keyof typeof PAINT];
  /** Top left corner, then the vectors to the right and down */
  corner: Vector;
  right: Vector;
  down: Vector;
  colour: string;
  /** The image it shows; until that is there, its colour */
  texture?: string;
}

/** The colours of the room, the same in both themes. */
export const ROOM_COLOURS = {
  outside: '#e4e0d6',
  wall: '#756d86',
  paper: '#fbfaf7',
  ink: '#241d33',
} as const;

const TRIM = '#efebe2';
const SHADE = '#cfcabd';
const WHITE = '#ffffff';
const UNLOADED = '#28201a';

/** The texture of the title above the door. */
export const TITLE = 'title';

const { half, eye, top, jamb, door } = ROOM;
const FULL = top + eye;

function doorFace(z: number, reach: number, colour: string) {
  const paint = reach === half ? PAINT.face : PAINT.front;
  const side = { paint, right: [reach - door.half, 0, 0], down: [0, -FULL, 0], colour } as const;

  return [
    { ...side, corner: [-reach, top, z] },
    { ...side, corner: [door.half, top, z] },
    {
      paint,
      corner: [-door.half, top, z],
      right: [door.half * 2, 0, 0],
      down: [0, door.top - top, 0],
      colour,
    },
  ] satisfies Surface[];
}

function entrance() {
  const edge = {
    paint: PAINT.flat,
    right: [0, 0, jamb],
    down: [0, -door.top - eye, 0],
    colour: TRIM,
  } as const;

  return [
    {
      paint: PAINT.flat,
      corner: [-half * 5, -eye, -1600],
      right: [half * 10, 0, 0],
      down: [0, 0, 1600 - jamb],
      colour: SHADE,
    },
    ...doorFace(-jamb, half * 4, ROOM_COLOURS.outside),
    ...doorFace(0, half, ROOM_COLOURS.wall),
    { ...edge, corner: [-door.half, door.top, -jamb] },
    { ...edge, corner: [door.half, door.top, -jamb] },
    {
      paint: PAINT.flat,
      corner: [-door.half, door.top, -jamb],
      right: [door.half * 2, 0, 0],
      down: [0, 0, jamb],
      colour: SHADE,
    },
  ] satisfies Surface[];
}

function sideWall(side: -1 | 1, depth: number) {
  const right = [0, 0, depth] as const;

  return [
    {
      paint: PAINT.wall,
      corner: [side * half, top, 0],
      right,
      down: [0, -FULL, 0],
      colour: ROOM_COLOURS.wall,
    },
    {
      paint: PAINT.flat,
      corner: [side * (half - 2), 16 - eye, 0],
      right,
      down: [0, -16, 0],
      colour: TRIM,
    },
  ] satisfies Surface[];
}

function hall(depth: number) {
  const across = [half * 2, 0, 0] as const;

  return [
    {
      paint: PAINT.floor,
      corner: [-half, -eye, -jamb],
      right: across,
      down: [0, 0, depth + jamb],
      colour: WHITE,
    },
    {
      paint: PAINT.ceiling,
      corner: [-half, top, 0],
      right: across,
      down: [0, 0, depth],
      colour: WHITE,
    },
    ...sideWall(-1, depth),
    ...sideWall(1, depth),
    {
      paint: PAINT.wall,
      corner: [-half, top, depth],
      right: across,
      down: [0, -FULL, 0],
      colour: ROOM_COLOURS.wall,
    },
  ] satisfies Surface[];
}

function hang({ id, kind, side, x, z, width, height }: Stop) {
  const [thick, edge] = kind === 'painting' ? [5, '#3a3029'] : [3, '#d9d5df'];

  const point = (along: number, up: number, out: number) =>
    (side === 0
      ? [x + along, up, z - out]
      : [side * (half - out), up, z - side * along]) satisfies Vector;

  const across = (by: number) => (side === 0 ? [by, 0, 0] : [0, 0, -side * by]) satisfies Vector;

  const outward: Vector = side === 0 ? [0, 0, -thick] : [-side * thick, 0, 0];
  const [left, over] = [-width / 2, height / 2];
  const border = { paint: PAINT.flat, right: outward, colour: edge };

  return [
    ...(side === 0
      ? []
      : [
          {
            paint: PAINT.glow,
            corner: point(-width * 1.2 - 60, height * 1.2 + 60, 1),
            right: across(width * 2.4 + 120),
            down: [0, -height * 2.4 - 120, 0] as const,
            colour: WHITE,
          },
        ]),
    {
      paint: PAINT.shadow,
      corner: point(left - 9, over - 3, 1.5),
      right: across(width + 18),
      down: [0, -height - 12, 0],
      colour: WHITE,
    },
    {
      paint: PAINT.image,
      corner: point(left, over, thick),
      right: across(width),
      down: [0, -height, 0],
      colour: kind === 'painting' ? UNLOADED : ROOM_COLOURS.paper,
      texture: id,
    },
    { ...border, corner: point(left, over, 0), down: [0, -height, 0] },
    { ...border, corner: point(-left, over, 0), down: [0, -height, 0] },
    { ...border, corner: point(left, over, 0), down: across(width) },
    { ...border, corner: point(left, -over, 0), down: across(width) },
  ] satisfies Surface[];
}

/** Every surface of the room and of what hangs in it. `title` is the size of the title over the door. */
export function roomSurfaces({ stops, depth }: Walk, title: { width: number; height: number }) {
  return [
    ...entrance(),
    ...hall(depth),
    {
      paint: PAINT.text,
      corner: [-title.width / 2, door.top + 28 + title.height, -jamb - 1],
      right: [title.width, 0, 0],
      down: [0, -title.height, 0],
      colour: WHITE,
      texture: TITLE,
    },
    ...stops.flatMap(stop => hang(stop)),
  ] satisfies Surface[];
}
