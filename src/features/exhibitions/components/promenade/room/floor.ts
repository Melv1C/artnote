import { type Material, MeshBasicMaterial, PlaneGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

import { ROOM } from '@/features/exhibitions/lib/promenade/room-size';
import type { Walk } from '@/features/exhibitions/lib/promenade/walk';

import type { Materials } from './materials';
import type { Stage } from './stage';
import { floorLight, type Pool } from './textures/light';
import { oak, OAK_SIZE } from './textures/oak';

const { half, eye, jamb } = ROOM;
const WIDTH = half * 2;

const VARNISH = {
  name: 'Varnish',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 seen; varying vec3 at;
void main() {
  seen = textureMatrix * vec4(position, 1.);
  at = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec4 seen; varying vec3 at;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = seen.xy / seen.w;
  vec3 ray = cameraPosition - at;
  float slant = 1. - ray.y / length(ray);
  float spin = hash(gl_FragCoord.xy) * 6.283;
  vec3 sum = vec3(0.);
  for (int i = 0; i < 8; i++) {
    float reach = sqrt((float(i) + .5) / 8.), angle = float(i) * 2.4 + spin;
    sum += min(texture2D(tDiffuse, uv + vec2(cos(angle) * .008, sin(angle) * .022) * reach).rgb, vec3(1.2));
  }
  gl_FragColor = vec4(sum / 8., .1 + .42 * pow(slant, 3.));
  #include <colorspace_fragment>
}`,
};

function layVarnish({ scene, keep }: Stage, depth: number) {
  const plane = keep(new PlaneGeometry(WIDTH, depth));

  const varnish = keep(
    new Reflector(plane, {
      shader: VARNISH,
      textureWidth: 512,
      textureHeight: 512,
      multisample: 0,
    }),
  );

  for (const material of [varnish.material].flat<(Material | Material[])[]>()) {
    material.transparent = true;

    material.depthWrite = false;
  }

  varnish.rotation.x = -Math.PI / 2;

  varnish.position.set(0, 0.6 - eye, -depth / 2);

  scene.add(varnish);
}

function addBench({ add, addBox }: Stage, materials: Materials, [x, ahead]: [number, number]) {
  add(new RoundedBoxGeometry(70, 15, 230, 4, 5), materials.leather, [x, 62 - eye, ahead]);

  addBox([60, 5, 216], materials.walnut, [x, 52 - eye, ahead]);

  addBox([54, 50, 6], materials.iron, [x, 25 - eye, ahead - 92]);

  addBox([54, 50, 6], materials.iron, [x, 25 - eye, ahead + 92]);
}

/** Lays the oak floor, its light and its varnish, and puts two benches before the conclusion. */
export function layFloor(stage: Stage, materials: Materials, { stops, depth }: Walk) {
  const { keep, addFlat } = stage;
  const full = depth + jamb;
  const map = keep(oak());

  const spots = stops
    .filter(({ z }) => z > 0)
    .map(({ side, x, z, width }) =>
      side === 0
        ? { x, ahead: z - 90, width, depth: 190, strength: 0.24 }
        : {
            x: side * (half - 90),
            ahead: z,
            width: 190,
            depth: width * 0.8 + 60,
            strength: 0.24,
          },
    ) satisfies Pool[];

  const benches = [-285, 285].map(x => ({
    x,
    ahead: depth - 330,
    width: 62,
    depth: 150,
    strength: -0.75,
  })) satisfies Pool[];

  map.repeat.set(WIDTH / OAK_SIZE.width, full / OAK_SIZE.height);

  const lightMap = keep(floorLight({ width: WIDTH, depth, pools: [...spots, ...benches] }));

  addFlat(
    [WIDTH, full],
    new MeshBasicMaterial({ map, lightMap, lightMapIntensity: Math.PI * 1.35 }),
    { place: [0, -eye, (depth - jamb) / 2], from: 'above' },
  );

  layVarnish(stage, depth);

  for (const { x, ahead } of benches) {
    addBench(stage, materials, [x, ahead]);
  }
}
