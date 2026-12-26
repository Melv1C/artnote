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
import { ROOM_COLOURS } from '@/features/exhibitions/lib/promenade/room-size';

import type { Materials } from './materials';
import { mouldingGeometry, type Place, type Stage } from './stage';

const UNLOADED = '#3a322c';

/** A painting or a panel, and the place of its middle. `yaw` turns it to the left, in radians. */
export interface Hanging {
  id: string;
  kind: 'painting' | 'panel';
  width: number;
  height: number;
  place: Place;
  yaw: number;
}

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
 * Hangs the paintings and the panels, and changes the images they show. `hang` returns what shows the
 * image; `addCutOut` gives the material of a picture without a frame or a panel, the title above the
 * door; `show` with null takes an image back.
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
    hang: ({ id, kind, width, height, place: [x, y, ahead], yaw }: Hanging, index: number) => {
      const isPainting = kind === 'painting';
      const material = addPicture(id, { empty: isPainting ? UNLOADED : ROOM_COLOURS.paper });
      const plane = keep(new PlaneGeometry(width, height));
      const front = new Mesh(plane, material);
      const group = new Group();

      group.position.set(x, y, -ahead);

      group.rotation.y = yaw;

      group.add(front);

      if (isPainting) {
        const frame = frameAt(index);
        const shade = new Mesh(plane, materials.shade);

        const moulding = keep(mouldingGeometry({ width, height, section: FRAMES[frame] }));

        front.position.z = 3.2;

        shade.position.z = 3.6;

        group.add(shade, new Mesh(moulding, materials[frame]));
      } else {
        const thick = Math.min(5, width * 0.03);
        const card = new Mesh(keep(new BoxGeometry(width, height, thick)), materials.card);

        front.position.z = thick + 0.1;

        card.position.z = thick / 2;

        group.add(card);
      }

      scene.add(group);

      return front;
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
