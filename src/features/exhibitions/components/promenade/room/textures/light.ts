import { CanvasTexture } from 'three';

import { createRandom, drawCanvas, paintPool } from './canvas-texture';

const LARGEST = 4096;
const SPOT = '255,240,214';
const CORNER = 90;

const SPOTS = [
  { reach: 1.15, strength: 0.34 },
  { reach: 0.72, strength: 0.2 },
];

const SHADOWS = [
  { drop: 20, blur: 30 },
  { drop: 6, blur: 8 },
];

/** Something hung on a wall. `at` is its middle along the wall, `down` its middle from the top. */
export interface Lit {
  at: number;
  down: number;
  width: number;
  height: number;
}

/** Light on the floor, or with a negative strength a shadow. `ahead` is measured from the door. */
export interface Pool {
  x: number;
  ahead: number;
  width: number;
  depth: number;
  strength: number;
}

type Scale = readonly [across: number, down: number];

const grey = (level: number) => {
  const value = Math.round(255 * level);

  return `rgb(${value},${Math.round(value * 0.99)},${Math.round(value * 0.97)})`;
};

function fillGradient(
  context: CanvasRenderingContext2D,
  { to, stops }: { to: readonly [number, number]; stops: readonly (readonly [number, string])[] },
) {
  const gradient = context.createLinearGradient(0, 0, ...to);

  for (const [at, colour] of stops) {
    gradient.addColorStop(at, colour);
  }

  context.fillStyle = gradient;

  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}

function addNoise(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  const pixels = context.getImageData(0, 0, width, height);
  const random = createRandom(11);

  for (let index = 0; index < pixels.data.length; index += 4) {
    const by = (random() - 0.5) * 5;

    pixels.data[index] += by;

    pixels.data[index + 1] += by;

    pixels.data[index + 2] += by;
  }

  context.putImageData(pixels, 0, 0);
}

function throwShadows(
  context: CanvasRenderingContext2D,
  lit: readonly Lit[],
  [across, down]: Scale,
) {
  context.fillStyle = '#222222';

  context.shadowColor = 'rgba(20,14,30,.5)';

  for (const { at, width, height, down: middle } of lit) {
    for (const { drop, blur } of SHADOWS) {
      context.shadowBlur = blur * down;

      context.shadowOffsetY = drop * down;

      context.fillRect(
        (at - width / 2) * across,
        (middle - height / 2) * down,
        width * across,
        height * down,
      );
    }
  }

  context.shadowColor = 'transparent';
}

function paintDaylight(context: CanvasRenderingContext2D, daylight: number, foot: number) {
  fillGradient(context, {
    to: [0, context.canvas.height],
    stops: [
      [0, grey(daylight * 0.72)],
      [0.12, grey(daylight * 0.95)],
      [0.45, grey(daylight)],
      [0.9, grey(daylight * foot)],
      [1, grey(daylight * foot * 0.75)],
    ],
  });
}

function paintSpots(
  context: CanvasRenderingContext2D,
  { lit, scale: [across, down], spot }: { lit: readonly Lit[]; scale: Scale; spot: number },
) {
  context.globalCompositeOperation = 'lighter';

  for (const { at, down: middle, width, height } of lit) {
    for (const { reach, strength } of SPOTS) {
      paintPool(context, {
        x: at * across,
        y: (middle - height * 0.12) * down,
        width: (width / 2 + 120) * reach * across,
        height: (height / 2 + 165) * reach * down,
        colour: SPOT,
        strength: strength * spot,
      });
    }
  }
}

function darkenCorners(context: CanvasRenderingContext2D, reach: number) {
  context.globalCompositeOperation = 'multiply';

  fillGradient(context, {
    to: [context.canvas.width, 0],
    stops: [
      [0, '#aeabb2'],
      [reach, '#ffffff'],
      [1 - reach, '#ffffff'],
      [1, '#aeabb2'],
    ],
  });

  context.globalCompositeOperation = 'source-over';
}

/**
 * The light on a wall: daylight, darker at the foot and in the corners, a spot on each thing hung
 * there and its shadow. Light is painted once, so a phone computes none while the reader walks.
 */
export function wallLight({
  length,
  height,
  lit,
  daylight = 0.4,
  spot = 1,
  foot = 0.72,
}: {
  length: number;
  height: number;
  lit: readonly Lit[];
  daylight?: number;
  spot?: number;
  foot?: number;
}) {
  const size = { width: Math.round(Math.min(LARGEST, length)), height: 512 };
  const scale: Scale = [size.width / length, size.height / height];

  const canvas = drawCanvas(size, context => {
    paintDaylight(context, daylight, foot);

    paintSpots(context, { lit, scale, spot });

    darkenCorners(context, CORNER / length);

    throwShadows(context, lit, scale);

    addNoise(context);
  });

  return new CanvasTexture(canvas);
}

/** The light on the floor: daylight in the middle of the room, and the pools of light. */
export function floorLight({
  width,
  depth,
  pools,
}: {
  width: number;
  depth: number;
  pools: readonly Pool[];
}) {
  const size = { width: 256, height: Math.round(Math.min(LARGEST, depth / 2)) };
  const [across, down] = [size.width / width, size.height / depth];

  const canvas = drawCanvas(size, context => {
    fillGradient(context, {
      to: [size.width, 0],
      stops: [
        [0, grey(0.26)],
        [0.07, grey(0.42)],
        [0.32, grey(0.59)],
        [0.5, grey(0.62)],
        [0.68, grey(0.59)],
        [0.93, grey(0.42)],
        [1, grey(0.26)],
      ],
    });

    for (const pool of pools) {
      const isLight = pool.strength > 0;

      context.globalCompositeOperation = isLight ? 'lighter' : 'source-over';

      paintPool(context, {
        x: (pool.x + width / 2) * across,
        y: (depth - pool.ahead) * down,
        width: pool.width * across,
        height: pool.depth * down,
        colour: isLight ? SPOT : '12,8,6',
        strength: Math.abs(pool.strength),
      });
    }

    addNoise(context);
  });

  return new CanvasTexture(canvas);
}
