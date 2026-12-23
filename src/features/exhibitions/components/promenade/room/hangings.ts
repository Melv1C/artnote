import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type WebGLProgramParametersWithUniforms,
} from 'three';

import { frameAt, FRAMES } from '@/features/exhibitions/lib/promenade/moulding';
import { ROOM, ROOM_COLOURS } from '@/features/exhibitions/lib/promenade/room-size';
import type { Stop } from '@/features/exhibitions/lib/promenade/walk';

import type { Materials } from './materials';
import { mouldingGeometry, type Stage } from './stage';

const UNLOADED = '#3a322c';

function decodeAfterFiltering(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#ifdef USE_MAP
      diffuseColor *= sRGBTransferEOTF(texture2D(map, vMapUv));
    #endif`,
  );
}

function createPicture(empty: string, isCutOut: boolean) {
  const material = new MeshBasicMaterial({
    color: empty,
    transparent: isCutOut,
    depthWrite: !isCutOut,
    visible: !isCutOut,
  });

  material.onBeforeCompile = decodeAfterFiltering;

  let texture: CanvasTexture | null = null;

  const show = (image: HTMLCanvasElement | null) => {
    texture?.dispose();

    texture = image && new CanvasTexture(image);

    if (texture) {
      texture.anisotropy = 8;
    }

    material.map = texture;

    material.visible = !isCutOut || texture !== null;

    material.color.set(texture ? '#ffffff' : empty);

    material.needsUpdate = true;
  };

  return { material, show };
}

/**
 * Hangs the paintings and the panels, and changes the images they show. `addCutOut` gives the
 * material of a picture that is not on the walk, the title above the door; `show` with null takes an
 * image back.
 */
export function createHangings({ scene, keep }: Stage, materials: Materials) {
  const pictures = new Map<string, ReturnType<typeof createPicture>>();

  const addPicture = (key: string, { empty = '#ffffff', isCutOut = false }) => {
    const picture = createPicture(empty, isCutOut);

    pictures.set(key, picture);

    return keep(picture.material);
  };

  return {
    addCutOut: (key: string) => addPicture(key, { isCutOut: true }),
    hang: ({ id, kind, side, x, z, width, height }: Stop, index: number) => {
      const isPainting = kind === 'painting';
      const material = addPicture(id, { empty: isPainting ? UNLOADED : ROOM_COLOURS.paper });
      const plane = keep(new PlaneGeometry(width, height));
      const front = new Mesh(plane, material);
      const group = new Group();

      group.position.set(side === 0 ? x : side * ROOM.half, 0, -z);

      group.rotation.y = (-side * Math.PI) / 2;

      group.add(front);

      if (isPainting) {
        const frame = frameAt(index);
        const shade = new Mesh(plane, materials.shade);

        const moulding = keep(mouldingGeometry({ width, height, section: FRAMES[frame] }));

        front.position.z = 3.2;

        shade.position.z = 3.6;

        group.add(shade, new Mesh(moulding, materials[frame]));
      } else {
        const card = new Mesh(keep(new BoxGeometry(width, height, 5)), materials.card);

        front.position.z = 5.1;

        card.position.z = 2.5;

        group.add(card);
      }

      scene.add(group);
    },
    show: (key: string, image: HTMLCanvasElement | null) => {
      pictures.get(key)?.show(image);
    },
    clear: () => {
      for (const { show } of pictures.values()) {
        show(null);
      }
    },
  };
}
