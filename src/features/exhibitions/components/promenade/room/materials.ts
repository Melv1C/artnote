import {
  MeshBasicMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { ROOM_COLOURS } from '@/features/exhibitions/lib/promenade/room-size';

import type { Stage } from './stage';
import { frameShade, limestone, plaster } from './textures/surfaces';

const WALL_LIGHT = Math.PI * 1.45;

function createSurroundings(renderer: WebGLRenderer) {
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const surroundings = generator.fromScene(room, 0.03);

  room.dispose();

  generator.dispose();

  return surroundings;
}

/**
 * The materials that several parts of the room share. `wall` and `stone` take how often their pattern
 * repeats across and up; without a light of its own, stone is lit evenly.
 */
export function createMaterials(renderer: WebGLRenderer, { keep }: Stage) {
  const { texture: envMap } = keep(createSurroundings(renderer));
  const [wallPattern, stonePattern] = [keep(plaster()), keep(limestone())];

  const shadeMap = keep(frameShade());

  const matt = (color: string, roughness: number) =>
    keep(new MeshStandardMaterial({ color, roughness, envMap, envMapIntensity: 0.35 }));

  const repeat = (pattern: Texture, [across, up]: readonly [number, number]) => {
    const texture = keep(pattern.clone());

    texture.repeat.set(across, up);

    return texture;
  };

  return {
    trim: matt(ROOM_COLOURS.trim, 0.6),
    walnut: matt('#3b2519', 0.42),
    leather: matt('#4a2f22', 0.48),
    iron: matt('#1d1c1f', 0.5),
    card: matt('#dcd8d0', 0.9),
    gilt: keep(
      new MeshStandardMaterial({
        color: '#a17c42',
        roughness: 0.4,
        metalness: 1,
        envMap,
        envMapIntensity: 0.95,
      }),
    ),
    lamp: keep(new MeshBasicMaterial({ color: '#fff3d6' })),
    ceiling: keep(new MeshBasicMaterial({ color: '#f3efe7' })),
    shade: keep(new MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false })),
    wall: (lightMap: Texture, times: readonly [number, number]) =>
      keep(
        new MeshBasicMaterial({
          color: ROOM_COLOURS.wall,
          map: repeat(wallPattern, times),
          lightMap: keep(lightMap),
          lightMapIntensity: WALL_LIGHT,
        }),
      ),
    stone: (times: readonly [number, number], lightMap?: Texture) =>
      keep(
        new MeshBasicMaterial({
          color: lightMap ? '#ffffff' : '#ddd7cb',
          map: repeat(stonePattern, times),
          lightMap: lightMap ? keep(lightMap) : null,
          lightMapIntensity: Math.PI * 1.5,
        }),
      ),
  };
}

export type Materials = ReturnType<typeof createMaterials>;
