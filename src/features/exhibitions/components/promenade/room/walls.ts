import { DoubleSide, PlaneGeometry, Shape, ShapeGeometry } from 'three';

import {
  ARCHITRAVE,
  frameAt,
  FRAMES,
  reachOf,
} from '@/features/exhibitions/lib/promenade/moulding';
import { HEIGHT, ROOM } from '@/features/exhibitions/lib/promenade/room-size';
import type { Stop, Walk } from '@/features/exhibitions/lib/promenade/walk';

import type { Materials } from './materials';
import { mouldingGeometry, type Stage } from './stage';
import { type Lit, wallLight } from './textures/light';
import { PLASTER_SIZE } from './textures/surfaces';

const { half, eye, top, jamb, door } = ROOM;
const FACADE = { half: 2400, top: 1500 };
const PAVING = 2600;

function lightOn(stop: Stop, index: number, { at, down }: { at: number; down: number }) {
  const { kind, width, height } = stop;
  const reach = kind === 'painting' ? (reachOf(FRAMES[frameAt(index)]) - 1) * 2 : 0;

  return { at, down, width: width + reach, height: height + reach } satisfies Lit;
}

function piercedWall(reach: number, height: number) {
  const wall = new Shape();

  wall.moveTo(-reach, -eye);

  wall.lineTo(-door.half, -eye);

  wall.lineTo(-door.half, door.top);

  wall.lineTo(door.half, door.top);

  wall.lineTo(door.half, -eye);

  wall.lineTo(reach, -eye);

  wall.lineTo(reach, height);

  wall.lineTo(-reach, height);

  return new ShapeGeometry(wall);
}

function piercedLight(reach: number, options: Omit<Parameters<typeof wallLight>[0], 'length'>) {
  const light = wallLight({ ...options, length: reach * 2 });

  light.repeat.set(1 / (reach * 2), 1 / options.height);

  light.offset.set(0.5, eye / options.height);

  return light;
}

function buildSideWall(
  { add, addBox }: Stage,
  { wall, trim }: Materials,
  { side, lit, depth }: { side: -1 | 1; lit: readonly Lit[]; depth: number },
) {
  const light = wallLight({ length: depth, height: HEIGHT.full, lit });
  const material = wall(light, [depth / PLASTER_SIZE, HEIGHT.full / PLASTER_SIZE]);
  const plane = new PlaneGeometry(depth, HEIGHT.full);

  add(plane, material, [side * half, HEIGHT.middle, depth / 2]).rotation.y = (-side * Math.PI) / 2;

  for (const [thick, height, y] of [
    [4, 24, 12 - eye],
    [6, 3, 25 - eye],
    [14, 12, top - 6],
    [7, 10, top - 17],
  ]) {
    addBox([thick, height, depth], trim, [side * (half - thick / 2), y, depth / 2]);
  }
}

/** Builds the side walls and the back wall, lit where something hangs. */
export function buildWalls(stage: Stage, materials: Materials, { stops, depth }: Walk) {
  const { add, addBox } = stage;

  for (const side of [-1, 1] as const) {
    const lit = stops.flatMap((stop, index) =>
      stop.side === side
        ? [lightOn(stop, index, { at: side === -1 ? stop.z : depth - stop.z, down: top })]
        : [],
    );

    buildSideWall(stage, materials, { side, lit, depth });
  }

  const light = wallLight({
    length: half * 2,
    height: HEIGHT.full,
    lit: stops.flatMap((stop, index) =>
      stop.side === 0 && stop.z > 0 ? [lightOn(stop, index, { at: half + stop.x, down: top })] : [],
    ),
  });

  add(
    new PlaneGeometry(half * 2, HEIGHT.full),
    materials.wall(light, [(half * 2) / PLASTER_SIZE, HEIGHT.full / PLASTER_SIZE]),
    [0, HEIGHT.middle, depth],
  );

  addBox([half * 2, 24, 4], materials.trim, [0, 12 - eye, depth - 2]);

  addBox([half * 2, 12, 14], materials.trim, [0, top - 6, depth - 7]);
}

/** Builds the front of the museum, its door, and the wall of the room around the door. */
export function buildEntrance(
  { add, addFlat }: Stage,
  { stone, wall, trim }: Materials,
  { stops }: Walk,
) {
  const doorHeight = (door.top + eye) * 2;

  const facadeLight = piercedLight(FACADE.half, {
    height: FACADE.top + eye,
    lit: stops.flatMap((stop, index) =>
      stop.z < 0 ? [lightOn(stop, index, { at: stop.x + FACADE.half, down: FACADE.top })] : [],
    ),
    daylight: 0.7,
    spot: 0.35,
    foot: 0.92,
  });

  const roomLight = piercedLight(half, { height: HEIGHT.full, lit: [] });
  const inside = wall(roomLight, [1 / PLASTER_SIZE, 1 / PLASTER_SIZE]);

  inside.side = DoubleSide;

  add(piercedWall(FACADE.half, FACADE.top), stone([1 / 300, 1 / 150], facadeLight), [0, 0, -jamb]);

  add(piercedWall(half, top), inside, [0, 0, 0.5]);

  add(mouldingGeometry({ width: door.half * 2, height: doorHeight, section: ARCHITRAVE }), trim, [
    0,
    door.top - doorHeight / 2,
    -jamb,
  ]);

  addFlat([FACADE.half * 2, PAVING], stone([(FACADE.half * 2) / 420, PAVING / 420]), {
    place: [0, -eye - 0.5, -jamb - PAVING / 2],
    from: 'above',
  });
}
