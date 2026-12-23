import {
  AmbientLight,
  Color,
  DirectionalLight,
  Fog,
  PerspectiveCamera,
  PlaneGeometry,
  WebGLRenderer,
} from 'three';

import { RAISED, TITLE_SIGN } from '@/features/exhibitions/lib/promenade/room-size';
import type { Camera, Walk } from '@/features/exhibitions/lib/promenade/walk';

import { buildCeiling } from './ceiling';
import { layFloor } from './floor';
import { createHangings } from './hangings';
import { createMaterials } from './materials';
import { createStage } from './stage';
import { buildEntrance, buildWalls } from './walls';

const HAZE = '#dfe5ea';

/** The key of the title above the door, among the ids of the stops. */
export const TITLE = 'title';

function createLens(renderer: WebGLRenderer, depth: number) {
  const { domElement: canvas } = renderer;
  const lens = new PerspectiveCamera(50, 1, 12, depth + 5000);
  let fitted = '';

  const fit = (width: number, height: number) => {
    const density = Math.min(2, globalThis.devicePixelRatio);
    const size = `${width} ${height} ${density}`;

    if (size !== fitted) {
      fitted = size;

      renderer.setPixelRatio(density);

      renderer.setSize(width, height, false);
    }
  };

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
  const sun = new DirectionalLight('#fff4e0', 1.1);

  scene.background = new Color(HAZE);

  scene.fog = new Fog(HAZE, 2600, 9000);

  sun.position.set(0.1, 1, 0.25);

  scene.add(new AmbientLight('#ffffff', 1.5), sun);

  buildEntrance(stage, materials, walk);

  buildWalls(stage, materials, walk);

  layFloor(stage, materials, walk);

  buildCeiling(stage, materials, walk);

  for (const [index, stop] of walk.stops.entries()) {
    hangings.hang(stop, index);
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
