import { createRandom, drawCanvas, tileTexture } from './canvas-texture';

const TILE = { width: 1024, height: 2048 };
const ROWS = 20;
const COLUMN = TILE.width / 2;
const PITCH = TILE.height / ROWS;
const SLOPE = COLUMN * 0.62;
const SEAM = 'rgba(48,28,14,.55)';

/** How many units of floor the oak covers before it repeats. */
export const OAK_SIZE = { width: 180, height: 360 } as const;

interface Plank {
  x: number;
  y: number;
  slope: number;
  index: number;
}

function paintGrain(
  context: CanvasRenderingContext2D,
  { x, y, slope }: Plank,
  random: () => number,
) {
  for (let line = 0; line < 46; line += 1) {
    const at = y + random() * PITCH;
    const bend = (random() - 0.5) * 14;

    context.strokeStyle =
      random() > 0.35
        ? `rgba(70,40,18,${0.03 + random() * 0.12})`
        : `rgba(255,232,196,${random() * 0.12})`;

    context.lineWidth = 0.6 + random() * 2.2;

    context.beginPath();

    context.moveTo(x, at);

    context.quadraticCurveTo(x + COLUMN / 2, at + slope / 2 + bend, x + COLUMN, at + slope);

    context.stroke();
  }
}

function paintPlank(context: CanvasRenderingContext2D, plank: Plank) {
  const { x, y, slope, index } = plank;
  const random = createRandom(index * 7919 + 13);
  const tone = (random() + random()) / 2;

  context.save();

  context.beginPath();

  context.moveTo(x, y);

  context.lineTo(x + COLUMN, y + slope);

  context.lineTo(x + COLUMN, y + slope + PITCH);

  context.lineTo(x, y + PITCH);

  context.closePath();

  context.clip();

  context.fillStyle = `hsl(${30 + tone * 5} ${36 + tone * 8}% ${49 + tone * 11}%)`;

  context.fillRect(x, y - COLUMN, COLUMN, PITCH + COLUMN * 2);

  paintGrain(context, plank, random);

  context.restore();

  context.strokeStyle = SEAM;

  context.lineWidth = 2.2;

  context.beginPath();

  context.moveTo(x, y);

  context.lineTo(x + COLUMN, y + slope);

  context.stroke();
}

/** An oak floor laid in « point de Hongrie ». */
export function oak() {
  return tileTexture(
    drawCanvas(TILE, context => {
      for (const side of [0, 1]) {
        const x = side * COLUMN;

        for (let row = -8; row < ROWS + 8; row += 1) {
          paintPlank(context, {
            x,
            y: row * PITCH - side * SLOPE,
            slope: side === 0 ? -SLOPE : SLOPE,
            index: ((row + ROWS) % ROWS) + side * ROWS,
          });
        }

        context.fillStyle = SEAM;

        context.fillRect(x - 1, 0, 2.4, TILE.height);
      }
    }),
  );
}
