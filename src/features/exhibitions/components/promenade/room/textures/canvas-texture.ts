import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Numbers from 0 to 1 that are the same at every visit. */
export function createRandom(seed: number) {
  let state = seed;

  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;

    return state / 4_294_967_296;
  };
}

/** Draws a texture on a canvas, so the room has no image of its own to download. */
export function drawCanvas(
  { width, height }: { width: number; height: number },
  paint: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('No 2D canvas to draw the room’s textures on');
  }

  canvas.width = width;

  canvas.height = height;

  paint(context);

  return canvas;
}

/** A drawing that repeats over a surface. */
export function tileTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);

  texture.colorSpace = SRGBColorSpace;

  texture.anisotropy = 8;

  texture.wrapS = RepeatWrapping;

  texture.wrapT = RepeatWrapping;

  return texture;
}

/** Fades from `colour` at the middle to nothing at the edge of an ellipse. `colour` is `r,g,b`. */
export function paintPool(
  context: CanvasRenderingContext2D,
  {
    x,
    y,
    width,
    height,
    colour,
    strength,
  }: { x: number; y: number; width: number; height: number; colour: string; strength: number },
) {
  const pool = context.createRadialGradient(0, 0, 0, 0, 0, 1);

  for (let step = 0; step <= 10; step += 1) {
    const at = step / 10;

    pool.addColorStop(at, `rgba(${colour},${strength * (1 - at * at) ** 2})`);
  }

  context.save();

  context.translate(x, y);

  context.scale(width, height);

  context.fillStyle = pool;

  context.fillRect(-1, -1, 2, 2);

  context.restore();
}
