// PROTOTYPE, throwaway: the hall in Three.js, with the promenade's materials, frames and light.
import {
  AmbientLight,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RingGeometry,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

import { artistNames } from '@/features/artworks/lib/artwork-display';
import { ARCHITRAVE } from '@/features/exhibitions/lib/promenade/moulding';
import { HEIGHT, ROOM } from '@/features/exhibitions/lib/promenade/room-size';

import { paintPanel, plainBlock, setPanel } from '../promenade/panel-canvas';
import { createHangings } from '../promenade/room/hangings';
import { createMaterials } from '../promenade/room/materials';
import { createStage, mouldingGeometry } from '../promenade/room/stage';
import { floorLight, type Pool, wallLight } from '../promenade/room/textures/light';
import { oak, OAK_SIZE } from '../promenade/room/textures/oak';
import { glassPanes, PLASTER_SIZE } from '../promenade/room/textures/surfaces';
import { EYE, type Hall, isHidden, type Notice, PARTITION, type Spot, TOP, type Wall } from './plan';

const HAZE = '#dfe5ea';
const CARTEL = { width: 250, scale: 0.26 };

/** Seen by the visitor's eyes, or from above with the visitor in the room. */
export type View =
  | ({ kind: 'eyes'; yaw: number; pitch: number } & Spot)
  | ({ kind: 'above'; azimuth: number; reach: number; look: Spot; yaw: number; bob: number } & Spot);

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

async function loadPainting(url: string, largest: number) {
  const image = new Image();

  image.crossOrigin = 'anonymous';

  image.src = url;

  await image.decode();

  const scale = Math.min(1, largest / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');

  canvas.width = Math.round(image.naturalWidth * scale);

  canvas.height = Math.round(image.naturalHeight * scale);

  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas;
}

function paintCartel({ title, year, artists }: Notice) {
  const names = artistNames(artists);

  const layout = setPanel(
    [...(names ? [plainBlock(names, 17)] : []), plainBlock(title, 23), ...(year ? [plainBlock(year, 16)] : [])],
    { width: CARTEL.width, maxHeight: 260, padding: 16 },
  );

  return { canvas: paintPanel(layout, CARTEL.width, 16), height: layout.height };
}

function createVisitor(keep: ReturnType<typeof createStage>['keep']) {
  const visitor = new Group();
  const coat = keep(new MeshStandardMaterial({ color: '#5a3ea6', roughness: 0.75 }));
  const skin = keep(new MeshStandardMaterial({ color: '#c99a78', roughness: 0.8 }));
  const hat = keep(new MeshStandardMaterial({ color: '#241d33', roughness: 0.9 }));
  const body = new Mesh(keep(new CapsuleGeometry(30, 120, 8, 24)), coat);
  const head = new Mesh(keep(new SphereGeometry(23, 24, 20)), skin);
  const beret = new Mesh(keep(new SphereGeometry(27, 24, 16)), hat);

  body.position.y = 95;

  body.scale.set(1, 1, 0.8);

  head.position.y = 208;

  beret.position.set(6, 224, 3);

  beret.scale.set(1, 0.42, 1);

  visitor.add(body, head, beret);

  return visitor;
}

export function createHallScene(canvas: HTMLCanvasElement, hall: Hall, notices: readonly Notice[], redraw: () => void) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });

  if (!context) {
    throw new Error('No WebGL 2');
  }

  const renderer = new WebGLRenderer({ canvas, context });
  const stage = createStage();
  const { scene, keep, add, addBox, addFlat } = stage;
  const materials = createMaterials(renderer, stage);
  const hangings = createHangings(stage, materials);
  const camera = new PerspectiveCamera(60, 1, 8, 12_000);
  const byId = new Map(notices.map(notice => [notice.id, notice]));
  const { width, depth } = hall;
  const fog = new Fog(HAZE, 2600, 9000);
  const sun = new DirectionalLight('#fff4e0', 1.1);
  const overhead = new Group();
  const targets: Mesh[] = [];

  const move = (group: Object3D, ...meshes: Object3D[]) => group.add(...meshes);

  sun.position.set(0.1, 1, 0.25);

  scene.add(new AmbientLight('#ffffff', 1.5), sun, overhead);

  let isClosed = false;
  let count = 0;

  const buildWall = (wall: Wall) => {
    const { length, partition, hung } = wall;
    const height = partition === null ? HEIGHT.full : PARTITION.height;
    const top = height - EYE;
    const group = new Group();
    const lit = hung.map(({ u, width: w, height: h }) => ({ at: u + length / 2, down: top, width: w + 20, height: h + 20 }));

    const surface = add(
      new PlaneGeometry(length, height),
      materials.wall(wallLight({ length, height, lit }), [length / PLASTER_SIZE, height / PLASTER_SIZE]),
      [0, top - height / 2, 0],
    );

    surface.userData.wall = true;

    targets.push(surface);

    move(group, surface, addBox([length, 24, 4], materials.trim, [0, 12 - EYE, -2]));

    if (partition === null) {
      move(group, addBox([length, 12, 14], materials.trim, [0, TOP - 6, -7]), addBox([length, 10, 7], materials.trim, [0, TOP - 17, -3.5]));
    }

    for (const painting of hung) {
      const notice = byId.get(painting.id);
      const { id, u, width: w, height: h } = painting;

      hangings.hang({ id, kind: 'painting', side: 0, x: 0, z: 0, width: w, height: h, scroll: 0 }, count);

      count += 1;

      const frame = scene.children.at(-1);

      if (!frame || !notice) {
        continue;
      }

      frame.position.set(u, 0, 0);

      move(group, frame);

      const [front] = frame.children;

      front.userData.id = id;

      targets.push(front as Mesh);

      const cartel = paintCartel(notice);
      const [cw, ch] = [CARTEL.width * CARTEL.scale, cartel.height * CARTEL.scale];
      const card = add(new PlaneGeometry(cw, ch), hangings.addCutOut(`cartel ${id}`), [u + w / 2 + 26 + cw / 2, -24, -1.6]);

      move(group, card, addBox([cw, ch, 1.4], materials.card, [u + w / 2 + 26 + cw / 2, -24, -0.7]));

      hangings.show(`cartel ${id}`, cartel.canvas);

      for (const by of [-38, 38]) {
        const lamp = new Group();
        const body = new Mesh(keep(new CylinderGeometry(6.5, 6.5, 26, 16)), materials.iron);
        const glass = new Mesh(keep(new CylinderGeometry(5.5, 5.5, 1, 16)), materials.lamp);

        glass.position.y = -13.4;

        lamp.add(body, glass);

        lamp.position.set(u + by, TOP - 24, 165);

        lamp.rotation.set(0.42, 0, by / 200);

        const holder = new Group();

        holder.add(lamp);

        holder.position.set(wall.x, 0, -wall.ahead);

        holder.rotation.y = wall.yaw;

        overhead.add(holder);
      }

      void loadPainting(notice.image.url, notices.length > 24 ? 700 : 1400).then(
        image => {
          if (!isClosed) {
            hangings.show(id, image);

            redraw();
          }
        },
        (error: unknown) => console.error('A painting could not be hung:', error),
      );
    }

    group.position.set(wall.x, 0, -wall.ahead);

    group.rotation.y = wall.yaw;

    scene.add(group);

    return { wall, group };
  };

  const walls = hall.walls.map(wall => buildWall(wall));

  // The door the visitor came in by, open on the daylight
  const entrance = walls.find(({ wall }) => wall.yaw === Math.PI && wall.partition === null);
  const doorHeight = ROOM.door.top + EYE;

  entrance?.group.add(
    add(new PlaneGeometry(ROOM.door.half * 2, doorHeight), new MeshBasicMaterial({ color: '#f4f7f9', fog: false }), [0, ROOM.door.top - doorHeight / 2, -0.8]),
    add(mouldingGeometry({ width: ROOM.door.half * 2, height: doorHeight * 2, section: ARCHITRAVE }), materials.trim, [0, -EYE, 0]),
  );

  const partitions = hall.partitions.map(({ x, ahead, width: w, depth: d }, index) => {
    const body = addBox([w, PARTITION.height, d - 1], materials.card, [x, PARTITION.height / 2 - EYE, ahead]);

    body.userData.wall = true;

    targets.push(body);

    return { parts: [body, ...walls.filter(({ wall }) => wall.partition === index).map(({ group }) => group)], body };
  });

  const pools = [
    ...hall.hung.map(({ x, ahead, yaw, width: w }) => {
      const [across, along] = [w * 0.8 + 60, 190];
      const isAcross = Math.abs(Math.cos(yaw)) > 0.5;

      return {
        x: x + Math.sin(yaw) * 90,
        ahead: ahead - Math.cos(yaw) * 90,
        width: isAcross ? across : along,
        depth: isAcross ? along : across,
        strength: 0.24,
      };
    }),
    ...hall.partitions.map(({ x, ahead, width: w }) => ({ x, ahead, width: w * 0.62, depth: 80, strength: -0.6 })),
    ...hall.benches.map(({ x, ahead }) => ({ x, ahead, width: 150, depth: 62, strength: -0.75 })),
  ] satisfies Pool[];

  const boards = keep(oak());

  boards.repeat.set(width / OAK_SIZE.width, depth / OAK_SIZE.height);

  const floor = addFlat(
    [width, depth],
    new MeshBasicMaterial({ map: boards, lightMap: keep(floorLight({ width, depth, pools })), lightMapIntensity: Math.PI * 1.35 }),
    { place: [0, -EYE, depth / 2], from: 'above' },
  );

  floor.userData.floor = true;

  targets.push(floor);

  const varnish = keep(new Reflector(keep(new PlaneGeometry(width, depth)), { shader: VARNISH, textureWidth: 512, textureHeight: 512, multisample: 0 }));

  for (const material of [varnish.material].flat<(Material | Material[])[]>()) {
    material.transparent = true;

    material.depthWrite = false;
  }

  varnish.rotation.x = -Math.PI / 2;

  varnish.position.set(0, 0.6 - EYE, -depth / 2);

  scene.add(varnish);

  for (const { x, ahead } of hall.benches) {
    add(new RoundedBoxGeometry(230, 15, 70, 4, 5), materials.leather, [x, 62 - EYE, ahead]);

    addBox([216, 5, 60], materials.walnut, [x, 52 - EYE, ahead]);

    addBox([6, 50, 54], materials.iron, [x - 92, 25 - EYE, ahead]);

    addBox([6, 50, 54], materials.iron, [x + 92, 25 - EYE, ahead]);
  }

  // The ceiling: a glass well, with a plain rim around it
  const rim = 260;
  const well = { width: width - rim * 2, depth: depth - rim * 2 };
  const panes = keep(glassPanes());
  const lit = new MeshBasicMaterial({ color: '#fbf8f2' });

  panes.repeat.set(well.width / 430, well.depth / 215);

  move(
    overhead,
    addFlat([well.width, well.depth], new MeshBasicMaterial({ map: panes, fog: false }), { place: [0, TOP + 60, depth / 2], from: 'below' }),
  );

  for (const side of [-1, 1]) {
    const across = add(new PlaneGeometry(well.depth, 60), lit, [(side * well.width) / 2, TOP + 30, depth / 2]);
    const along = add(new PlaneGeometry(well.width, 60), lit, [0, TOP + 30, depth / 2 + (side * well.depth) / 2]);

    across.rotation.y = (-side * Math.PI) / 2;

    along.rotation.y = side === 1 ? 0 : Math.PI;

    move(
      overhead,
      across,
      along,
      addFlat([rim, depth], materials.ceiling, { place: [side * (width / 2 - rim / 2), TOP, depth / 2], from: 'below' }),
      addFlat([well.width, rim], materials.ceiling, { place: [0, TOP, depth / 2 + side * (depth / 2 - rim / 2)], from: 'below' }),
      addBox([6, 8, well.depth], materials.trim, [side * (well.width / 2 + 2), TOP - 3, depth / 2]),
      addBox([well.width, 8, 6], materials.trim, [0, TOP - 3, depth / 2 + side * (well.depth / 2 + 2)]),
    );
  }

  const visitor = createVisitor(keep);
  const glow = keep(new MeshBasicMaterial({ color: '#0c0806', transparent: true, opacity: 0.32, depthWrite: false }));
  const ground = new Mesh(keep(new CircleGeometry(38, 32)), glow);
  const ring = new Mesh(keep(new RingGeometry(26, 33, 40)), keep(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })));

  ground.rotation.x = -Math.PI / 2;

  ring.rotation.x = -Math.PI / 2;

  ring.visible = false;

  scene.add(visitor, ground, ring);

  const fit = () => {
    const { clientWidth, clientHeight } = canvas;
    const density = Math.min(2, globalThis.devicePixelRatio);

    if (canvas.width !== Math.floor(clientWidth * density) || canvas.height !== Math.floor(clientHeight * density)) {
      renderer.setPixelRatio(density);

      renderer.setSize(clientWidth, clientHeight, false);
    }

    camera.aspect = clientWidth / clientHeight;
  };

  const showFrom = (view: View) => {
    const isAbove = view.kind === 'above';

    fit();

    scene.background = new Color(isAbove ? '#cfc6d8' : HAZE);

    scene.fog = isAbove ? null : fog;

    overhead.visible = !isAbove;

    visitor.visible = isAbove;

    ground.visible = isAbove;

    if (view.kind === 'eyes') {
      camera.fov = eyesFov(camera.aspect);

      camera.position.set(view.x, 0, -view.ahead);

      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    } else {
      const lift = 0.62;
      const flat = Math.cos(lift) * view.reach;

      camera.fov = 26;

      camera.position.set(view.look.x + Math.sin(view.azimuth) * flat, Math.sin(lift) * view.reach - 120, -view.look.ahead + Math.cos(view.azimuth) * flat);

      camera.lookAt(view.look.x, -120, -view.look.ahead);

      visitor.position.set(view.x, view.bob - EYE, -view.ahead);

      visitor.rotation.y = view.yaw;

      ground.position.set(view.x, 1.4 - EYE, -view.ahead);
    }

    camera.updateProjectionMatrix();

    camera.updateMatrixWorld();

    const at = { x: camera.position.x, ahead: -camera.position.z };

    for (const { wall, group } of walls) {
      group.visible = Math.sin(wall.yaw) * (at.x - wall.x) - Math.cos(wall.yaw) * (at.ahead - wall.ahead) > 0;
    }

    for (const [index, { parts }] of partitions.entries()) {
      // From above, a partition low on the way to the visitor steps aside
      const away = { x: view.x + (at.x - view.x) * 0.28, ahead: view.ahead + (at.ahead - view.ahead) * 0.28 };
      const isInTheWay = isAbove && isHidden([hall.partitions[index]], view, away);

      if (isInTheWay) {
        for (const part of parts) {
          part.visible = false;
        }
      } else {
        parts[0].visible = true;
      }
    }
  };

  const caster = new Raycaster();

  return {
    render: (view: View) => {
      showFrom(view);

      renderer.render(scene, camera);
    },
    /** What is under a point of the canvas: a painting, a spot on the floor, or nothing. */
    pick: (x: number, y: number) => {
      caster.setFromCamera(new Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2), camera);

      const [hit] = caster.intersectObjects(targets.filter(({ visible, parent }) => visible && parent?.visible !== false && parent?.parent?.visible !== false), false);

      if (!hit) {
        return null;
      }

      const { id } = hit.object.userData as { id?: string };

      return {
        id,
        spot: hit.object.userData.floor ? ({ x: hit.point.x, ahead: -hit.point.z } satisfies Spot) : null,
      };
    },
    mark: (spot: Spot | null) => {
      ring.visible = spot !== null;

      if (spot) {
        ring.position.set(spot.x, 1.6 - EYE, -spot.ahead);
      }
    },
    close: () => {
      isClosed = true;

      hangings.clear();

      stage.clear();

      renderer.dispose();
    },
  };
}

export const eyesFov = (aspect: number) => (aspect > 1 ? 56 : 70);
