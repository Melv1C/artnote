import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  type Material,
  Mesh,
  PlaneGeometry,
  Scene,
  type WebGLRenderer,
} from 'three';

import { mouldingPoints } from '@/features/exhibitions/lib/promenade/moulding';

/** Right, up from the eye, and ahead from the door, as the walk is planned. */
export type Place = readonly [x: number, y: number, ahead: number];

const HAZE = '#dfe5ea';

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

/** Lights the scene with the day, and puts the haze outside. */
export function letDaylightIn({ scene }: Stage) {
  const sun = new DirectionalLight('#fff4e0', 1.1);

  sun.position.set(0.1, 1, 0.25);

  scene.background = new Color(HAZE);

  scene.fog = new Fog(HAZE, 2600, 9000);

  scene.add(new AmbientLight('#ffffff', 1.5), sun);
}

/** Keeps the drawing as sharp as the canvas, whatever its size on the page. */
export function createFit(renderer: WebGLRenderer) {
  let fitted = '';

  return (width: number, height: number) => {
    const density = Math.min(2, globalThis.devicePixelRatio);
    const size = `${width} ${height} ${density}`;

    if (size !== fitted) {
      fitted = size;

      renderer.setPixelRatio(density);

      renderer.setSize(width, height, false);
    }
  };
}
