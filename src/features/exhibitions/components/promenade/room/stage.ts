import {
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  type Material,
  Mesh,
  PlaneGeometry,
  Scene,
} from 'three';

import { mouldingPoints } from '@/features/exhibitions/lib/promenade/moulding';

/** Right, up from the eye, and ahead from the door, as the walk is planned. */
export type Place = readonly [x: number, y: number, ahead: number];

interface Disposable {
  dispose: () => void;
}

/** A moulding's shape, to run around a painting or a door. */
export function mouldingGeometry(options: Parameters<typeof mouldingPoints>[0]) {
  const geometry = new BufferGeometry();

  geometry.setAttribute('position', new Float32BufferAttribute(mouldingPoints(options), 3));

  geometry.computeVertexNormals();

  return geometry;
}

/**
 * The scene, with the means to furnish it. `keep` holds what the graphics card must forget once
 * the reader leaves (`clear`).
 */
export function createStage() {
  const scene = new Scene();
  const kept = new Set<Disposable>();

  const keep = <Kept extends Disposable>(thing: Kept) => {
    kept.add(thing);

    return thing;
  };

  const add = (geometry: BufferGeometry, material: Material, [x, y, ahead]: Place) => {
    const mesh = new Mesh(keep(geometry), keep(material));

    mesh.position.set(x, y, -ahead);

    scene.add(mesh);

    return mesh;
  };

  return {
    scene,
    keep,
    add,
    addBox: (size: Place, material: Material, place: Place) =>
      add(new BoxGeometry(...size), material, place),
    addFlat: (
      [width, depth]: readonly [number, number],
      material: Material,
      { place, from }: { place: Place; from: 'above' | 'below' },
    ) => {
      const plane = add(new PlaneGeometry(width, depth), material, place);

      plane.rotation.x = from === 'above' ? -Math.PI / 2 : Math.PI / 2;

      return plane;
    },
    clear: () => {
      for (const thing of kept) {
        thing.dispose();
      }

      kept.clear();

      scene.clear();
    },
  };
}

export type Stage = ReturnType<typeof createStage>;
