import { CylinderGeometry, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry } from 'three';

import { ROOM } from '@/features/exhibitions/lib/promenade/room-size';
import type { Stop, Walk } from '@/features/exhibitions/lib/promenade/walk';

import type { Materials } from './materials';
import type { Place, Stage } from './stage';
import { glassPanes } from './textures/surfaces';

const { half, top } = ROOM;
const WELL = { half: 215, up: 60, margin: 120 };
const RIM = half - WELL.half;
const ROW = 215;
const TRACK = half - 165;
const LAMP = { radius: 6.5, length: 26 };

/** A lamp under the ceiling, and what it lights. */
export interface Lamp {
  from: Place;
  to: Place;
}

function lampsOf({ side, x, z }: Stop) {
  return [-38, 38].map(by =>
    side === 0
      ? { from: [x + by, top - 24, z - 170], to: [x + by / 3, 0, z] }
      : { from: [side * TRACK, top - 24, z + by], to: [side * half, 0, z + by / 3] },
  ) satisfies Lamp[];
}

export function hangLamps(
  { scene, keep }: Stage,
  { iron, lamp }: Materials,
  lamps: readonly Lamp[],
) {
  const { radius, length } = LAMP;
  const body = keep(new CylinderGeometry(radius, radius, length, 20));
  const glass = keep(new CylinderGeometry(radius - 1, radius - 1, 1, 20));
  const bodies = keep(new InstancedMesh(body, iron, lamps.length));
  const glasses = keep(new InstancedMesh(glass, lamp, lamps.length));
  const pose = new Object3D();

  for (const [index, { from, to }] of lamps.entries()) {
    pose.position.set(from[0], from[1], -from[2]);

    pose.lookAt(to[0], to[1], -to[2]);

    pose.rotateX(Math.PI / 2);

    pose.updateMatrix();

    bodies.setMatrixAt(index, pose.matrix);

    pose.translateY(length / 2);

    pose.updateMatrix();

    glasses.setMatrixAt(index, pose.matrix);
  }

  scene.add(bodies, glasses);
}

function layGlass({ keep, add, addFlat }: Stage, { ceiling }: Materials, depth: number) {
  const length = depth - WELL.margin * 2;
  const map = keep(glassPanes());
  const lit = new MeshBasicMaterial({ color: '#fbf8f2' });
  const middle = top + WELL.up / 2;

  map.repeat.set(1, length / ROW);

  addFlat([WELL.half * 2, length], new MeshBasicMaterial({ map, fog: false }), {
    place: [0, top + WELL.up, depth / 2],
    from: 'below',
  });

  for (const side of [-1, 1]) {
    const cheek = new PlaneGeometry(length, WELL.up);

    add(cheek, lit, [side * WELL.half, middle, depth / 2]).rotation.y = (-side * Math.PI) / 2;
  }

  add(new PlaneGeometry(WELL.half * 2, WELL.up), ceiling, [0, middle, depth - WELL.margin]);
}

/** Closes the room with a glass ceiling, and hangs the lamps that light each stop. */
export function buildCeiling(stage: Stage, materials: Materials, { stops, depth }: Walk) {
  const { addBox, addFlat } = stage;
  const { ceiling, trim, iron } = materials;
  const { margin } = WELL;

  for (const side of [-1, 1]) {
    addFlat([RIM, depth], ceiling, {
      place: [side * (half - RIM / 2), top, depth / 2],
      from: 'below',
    });

    addBox([6, 8, depth - margin * 2], trim, [side * (WELL.half + 2), top - 3, depth / 2]);

    addBox([5, 5, depth - 160], iron, [side * TRACK, top - 3, depth / 2]);
  }

  for (const ahead of [margin / 2, depth - margin / 2]) {
    addFlat([WELL.half * 2, margin], ceiling, { place: [0, top, ahead], from: 'below' });
  }

  addBox([260, 5, 5], iron, [0, top - 3, depth - 170]);

  layGlass(stage, materials, depth);

  hangLamps(
    stage,
    materials,
    stops.filter(({ z }) => z > 0).flatMap(stop => lampsOf(stop)),
  );
}
