import {
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  RingGeometry,
  Vector2,
  type WebGLRenderer,
} from 'three';

import { createFit, type Stage } from '@/features/exhibitions/components/promenade/room/stage';
import type { Spot } from '@/features/exhibitions/lib/hall/plan';
import type { Visitor } from '@/features/exhibitions/lib/hall/visitor';
import { ROOM } from '@/features/exhibitions/lib/promenade/room-size';

function createMark({ keep, scene }: Stage) {
  const ring = new Mesh(
    keep(new RingGeometry(26, 33, 40)),
    keep(
      new MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    ),
  );

  ring.rotation.x = -Math.PI / 2;

  ring.visible = false;

  scene.add(ring);

  return (spot: Spot | null) => {
    ring.visible = spot !== null;

    if (spot) {
      ring.position.set(spot.x, 1.6 - ROOM.eye, -spot.ahead);
    }
  };
}

/**
 * The visitor's eyes: what they see, and the mark on the floor where they would go. `pick` tells what
 * is under a point of the canvas: a painting, a spot on the floor, or neither.
 */
export function createEyes({
  renderer,
  stage,
  floor,
  walls,
  paintings,
}: {
  renderer: WebGLRenderer;
  stage: Stage;
  floor: Mesh;
  walls: readonly Mesh[];
  paintings: readonly { id: string; mesh: Mesh }[];
}) {
  const { domElement: canvas } = renderer;
  const lens = new PerspectiveCamera(60, 1, 8, 14_000);
  const caster = new Raycaster();
  const fit = createFit(renderer);
  const ids = new Map<unknown, string>(paintings.map(({ id, mesh }) => [mesh, id]));
  const targets = [floor, ...walls, ...paintings.map(({ mesh }) => mesh)];

  return {
    lens,
    mark: createMark(stage),
    point: ({ x, ahead, yaw, pitch, lens: seen }: Visitor) => {
      const { clientWidth: width, clientHeight: height } = canvas;

      fit(width, height);

      lens.aspect = width / height;

      lens.fov = (seen * 180) / Math.PI;

      lens.position.set(x, 0, -ahead);

      lens.rotation.set(pitch, yaw, 0, 'YXZ');

      lens.updateProjectionMatrix();

      lens.updateMatrixWorld();
    },
    pick: ({ x, y }: { x: number; y: number }) => {
      const { clientWidth, clientHeight } = canvas;

      caster.setFromCamera(
        new Vector2((x / clientWidth) * 2 - 1, 1 - (y / clientHeight) * 2),
        lens,
      );

      const hit = caster.intersectObjects(targets, false).at(0);

      return {
        painting: ids.get(hit?.object),
        spot:
          hit?.object === floor
            ? ({ x: hit.point.x, ahead: -hit.point.z } satisfies Spot)
            : undefined,
      };
    },
  };
}
