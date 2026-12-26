import { PerspectiveCamera, PlaneGeometry, WebGLRenderer } from 'three';

import { RAISED, ROOM, TITLE_SIGN } from '@/features/exhibitions/lib/promenade/room-size';
import type { Camera, Walk } from '@/features/exhibitions/lib/promenade/walk';

import { buildCeiling } from './ceiling';
import { layFloor } from './floor';
import { createHangings } from './hangings';
import { createMaterials } from './materials';
import { createFit, createStage, letDaylightIn } from './stage';
import { buildEntrance, buildWalls } from './walls';

/** The key of the title above the door, among the ids of the stops. */
export const TITLE = 'title';

function createLens(renderer: WebGLRenderer, depth: number) {
  const { domElement: canvas } = renderer;
  const lens = new PerspectiveCamera(50, 1, 12, depth + 5000);
  const fit = createFit(renderer);

  const point = (camera: Camera) => {
    const { clientWidth: width, clientHeight: height } = canvas;

    fit(width, height);

    lens.fov = (Math.atan(height / 2 / camera.lens) * 360) / Math.PI;

    lens.aspect = width / height;

    lens.setViewOffset(width, height, 0, RAISED, width, height);

    lens.position.set(camera.x, 0, -camera.z);

    lens.rotation.y = (-camera.turn * Math.PI) / 180;
  };

  return { lens, point };
}

/**
 * Builds the room of a walk with Three.js: the only module that brings it in, so a reader downloads
 * it with their first promenade. `titleHeight` is the height of the title above the door.
 */
export function createRoom(
  { canvas, context }: { canvas: HTMLCanvasElement; context: WebGL2RenderingContext },
  walk: Walk,
  titleHeight: number,
) {
  const renderer = new WebGLRenderer({ canvas, context });
  const stage = createStage();
  const materials = createMaterials(renderer, stage);
  const hangings = createHangings(stage, materials);
  const { lens, point } = createLens(renderer, walk.depth);
  const { scene, add } = stage;

  letDaylightIn(stage);

  buildEntrance(stage, materials, walk);

  buildWalls(stage, materials, walk);

  layFloor(stage, materials, walk);

  buildCeiling(stage, materials, walk);

  for (const [index, { side, x, z, ...stop }] of walk.stops.entries()) {
    const place = [side === 0 ? x : side * ROOM.half, 0, z] as const;

    hangings.hang({ ...stop, place, yaw: (-side * Math.PI) / 2 }, index);
  }

  add(new PlaneGeometry(TITLE_SIGN.width, titleHeight), hangings.addCutOut(TITLE), [
    0,
    TITLE_SIGN.bottom + titleHeight / 2,
    TITLE_SIGN.z,
  ]);

  return {
    show: hangings.show,
    draw: (camera: Camera) => {
      point(camera);

      renderer.render(scene, lens);
    },
    destroy: () => {
      hangings.clear();

      stage.clear();

      renderer.dispose();
    },
  };
}
