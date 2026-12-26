import { type Material, MeshBasicMaterial, PlaneGeometry } from 'three';

import type { Materials } from '@/features/exhibitions/components/promenade/room/materials';
import {
  mouldingGeometry,
  type Place,
  type Stage,
} from '@/features/exhibitions/components/promenade/room/stage';
import { wallLight } from '@/features/exhibitions/components/promenade/room/textures/light';
import { PLASTER_SIZE } from '@/features/exhibitions/components/promenade/room/textures/surfaces';
import { type Hall, placeOnWall } from '@/features/exhibitions/lib/hall/plan';
import { ARCHITRAVE } from '@/features/exhibitions/lib/promenade/moulding';
import { HEIGHT, ROOM } from '@/features/exhibitions/lib/promenade/room-size';

const { eye, top, door } = ROOM;
const PARTITION_HEIGHT = 460;
const FRAMES = 20;

type Wall = Hall['walls'][number];

function plaster(
  { add }: Stage,
  { wall: paint }: Materials,
  { x, ahead, yaw, length, paintings, height }: Wall & { height: number },
) {
  const above = height - eye;

  const lit = paintings.map(painting => ({
    at: painting.at + length / 2,
    down: above,
    width: painting.width + FRAMES,
    height: painting.height + FRAMES,
  }));

  const surface = add(
    new PlaneGeometry(length, height),
    paint(wallLight({ length, height, lit }), [length / PLASTER_SIZE, height / PLASTER_SIZE]),
    [x, above - height / 2, ahead],
  );

  surface.rotation.y = yaw;

  return surface;
}

function addTrim(
  { addBox }: Stage,
  material: Material,
  { wall, y, height, thick }: { wall: Wall; y: number; height: number; thick: number },
) {
  const { x, ahead } = placeOnWall(wall, 0, thick / 2);

  addBox([wall.length, height, thick], material, [x, y, ahead]).rotation.y = wall.yaw;
}

function buildDoor({ add }: Stage, { trim }: Materials) {
  const height = door.top + eye;
  const daylight = new MeshBasicMaterial({ color: '#f4f7f9', fog: false });
  const moulding = { width: door.half * 2, height: height * 2, section: ARCHITRAVE };

  for (const [geometry, material, place] of [
    [new PlaneGeometry(door.half * 2, height), daylight, [0, door.top - height / 2, 0.8]],
    [mouldingGeometry(moulding), trim, [0, -eye, 0]],
  ] satisfies [PlaneGeometry | ReturnType<typeof mouldingGeometry>, Material, Place][]) {
    add(geometry, material, place).rotation.y = Math.PI;
  }
}

/**
 * Builds the walls of « La salle », lit where a painting hangs, the door the visitor came in by, and
 * the partitions. Returns what hides the floor and the paintings behind.
 */
export function buildHallWalls(stage: Stage, materials: Materials, hall: Hall) {
  const { outer, faces, partitions, width } = hall;
  const { trim, card } = materials;
  const entrance = { x: 0, ahead: 0, yaw: Math.PI, length: width, paintings: [] };

  const sides = [...outer, entrance].map(wall => {
    addTrim(stage, trim, { wall, y: 12 - eye, height: 24, thick: 4 });

    addTrim(stage, trim, { wall, y: top - 6, height: 12, thick: 14 });

    addTrim(stage, trim, { wall, y: top - 17, height: 10, thick: 7 });

    return plaster(stage, materials, { ...wall, height: HEIGHT.full });
  });

  const surfaces = faces.map(wall => {
    addTrim(stage, trim, { wall, y: 12 - eye, height: 24, thick: 4 });

    return plaster(stage, materials, { ...wall, height: PARTITION_HEIGHT });
  });

  const bodies = partitions.map(({ x, ahead, width: length, depth }) =>
    stage.addBox([length, PARTITION_HEIGHT, depth - 1], card, [
      x,
      PARTITION_HEIGHT / 2 - eye,
      ahead,
    ]),
  );

  buildDoor(stage, materials);

  return [...sides, ...surfaces, ...bodies];
}
