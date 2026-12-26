import { MeshBasicMaterial, PlaneGeometry } from 'three';

import { hangLamps, type Lamp } from '@/features/exhibitions/components/promenade/room/ceiling';
import type { Materials } from '@/features/exhibitions/components/promenade/room/materials';
import type { Stage } from '@/features/exhibitions/components/promenade/room/stage';
import { glassPanes } from '@/features/exhibitions/components/promenade/room/textures/surfaces';
import { type Hall, type HungPainting, placeOnWall } from '@/features/exhibitions/lib/hall/plan';
import { ROOM } from '@/features/exhibitions/lib/promenade/room-size';

const { top } = ROOM;
const RIM = 260;
const RISE = 60;
const PANES = { width: 430, height: 215 };
const LAMPS_OUT = 165;

const lampsOf = (painting: HungPainting) =>
  [-38, 38].map(by => {
    const from = placeOnWall(painting, by, LAMPS_OUT);
    const to = placeOnWall(painting, by / 3);

    return { from: [from.x, top - 24, from.ahead], to: [to.x, 0, to.ahead] };
  }) satisfies Lamp[];

function layGlass({ keep, add, addFlat }: Stage, { width, depth }: Hall) {
  const well = { width: width - RIM * 2, depth: depth - RIM * 2 };
  const map = keep(glassPanes());
  const lit = new MeshBasicMaterial({ color: '#fbf8f2' });

  map.repeat.set(well.width / PANES.width, well.depth / PANES.height);

  addFlat([well.width, well.depth], new MeshBasicMaterial({ map, fog: false }), {
    place: [0, top + RISE, depth / 2],
    from: 'below',
  });

  for (const side of [-1, 1]) {
    add(new PlaneGeometry(well.depth, RISE), lit, [
      (side * well.width) / 2,
      top + RISE / 2,
      depth / 2,
    ]).rotation.y = (-side * Math.PI) / 2;

    add(new PlaneGeometry(well.width, RISE), lit, [
      0,
      top + RISE / 2,
      depth / 2 + (side * well.depth) / 2,
    ]).rotation.y = side === 1 ? 0 : Math.PI;
  }

  return well;
}

/** Closes « La salle » with a glass ceiling inside a plain rim, and hangs the lamps of each painting. */
export function buildHallCeiling(stage: Stage, materials: Materials, hall: Hall) {
  const { addFlat, addBox } = stage;
  const { ceiling, trim, iron } = materials;
  const { width, depth, paintings } = hall;
  const well = layGlass(stage, hall);

  for (const side of [-1, 1]) {
    const middle = depth / 2;
    const [x, ahead] = [(side * (width - RIM)) / 2, middle + (side * (depth - RIM)) / 2];

    addFlat([RIM, depth], ceiling, { place: [x, top, middle], from: 'below' });

    addFlat([well.width, RIM], ceiling, { place: [0, top, ahead], from: 'below' });

    addBox([6, 8, well.depth], trim, [side * (well.width / 2 + 2), top - 3, middle]);

    addBox([well.width, 8, 6], trim, [0, top - 3, middle + side * (well.depth / 2 + 2)]);
  }

  for (const painting of paintings) {
    const { x, ahead } = placeOnWall(painting, 0, LAMPS_OUT);

    addBox([120, 5, 5], iron, [x, top - 3, ahead]).rotation.y = painting.yaw;
  }

  hangLamps(
    stage,
    materials,
    paintings.flatMap(painting => lampsOf(painting)),
  );
}
