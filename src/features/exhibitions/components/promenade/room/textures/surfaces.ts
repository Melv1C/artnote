import { createRandom, drawCanvas, tileTexture } from './canvas-texture';

const PLASTER = 512;
const STONE = { width: 1024, height: 512 };
const COURSE = STONE.height / 2;
const BLOCK = STONE.width / 2;
const PANE = { width: 128, height: 256, count: 4 };

/** How many units of wall the plaster covers before it repeats. */
export const PLASTER_SIZE = 260;

/** Slightly uneven plaster, near white: the colour of the wall multiplies it. */
export function plaster() {
  const random = createRandom(3);

  return tileTexture(
    drawCanvas({ width: PLASTER, height: PLASTER }, context => {
      context.fillStyle = '#f4f4f4';

      context.fillRect(0, 0, PLASTER, PLASTER);

      for (let spot = 0; spot < 5200; spot += 1) {
        const [x, y, radius] = [random() * PLASTER, random() * PLASTER, 2 + random() * 9];

        context.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.028)' : 'rgba(120,115,130,.009)';

        for (const [across, down] of [
          [0, 0],
          [-PLASTER, 0],
          [0, -PLASTER],
          [-PLASTER, -PLASTER],
        ]) {
          context.beginPath();

          context.arc(x + across + radius, y + down + radius, radius, 0, Math.PI * 2);

          context.fill();
        }
      }
    }),
  );
}

function paintBlocks(context: CanvasRenderingContext2D, row: number) {
  const [y, shift] = [row * COURSE, (row * BLOCK) / 2];

  for (let block = -1; block < 2; block += 1) {
    const tone = createRandom(((block + 2) % 2) + row * 2 + 5)();

    context.fillStyle = `hsl(42 ${17 + tone * 6}% ${84 + tone * 4}%)`;

    context.fillRect(block * BLOCK + shift, y, BLOCK, COURSE);
  }
}

function paintJoints(context: CanvasRenderingContext2D, row: number) {
  const [y, shift] = [row * COURSE, (row * BLOCK) / 2];

  context.fillStyle = 'rgba(95,82,62,.42)';

  context.fillRect(0, y, STONE.width, 3);

  context.fillRect(shift, y, 3, COURSE);

  context.fillRect(shift + BLOCK, y, 3, COURSE);

  context.fillStyle = 'rgba(255,255,255,.55)';

  context.fillRect(0, y + 3, STONE.width, 2);
}

/** Two courses of pale limestone. */
export function limestone() {
  const random = createRandom(21);

  return tileTexture(
    drawCanvas(STONE, context => {
      paintBlocks(context, 0);

      paintBlocks(context, 1);

      for (let speck = 0; speck < 6000; speck += 1) {
        context.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(110,95,70,.06)';

        context.fillRect(
          random() * STONE.width,
          random() * STONE.height,
          1 + random() * 5,
          1 + random() * 2,
        );
      }

      paintJoints(context, 0);

      paintJoints(context, 1);
    }),
  );
}

/** One row of the glass ceiling's frosted panes. */
export function glassPanes() {
  const { width, height, count } = PANE;

  return tileTexture(
    drawCanvas({ width: width * count, height }, context => {
      for (let pane = 0; pane < count; pane += 1) {
        const [x, y] = [pane * width, height / 2];
        const glow = context.createRadialGradient(x + width / 2, y, 10, x + width / 2, y, 150);

        glow.addColorStop(0, '#ffffff');

        glow.addColorStop(1, '#e4e9ee');

        context.fillStyle = glow;

        context.fillRect(x, 0, width, height);

        context.fillStyle = '#b9b6b0';

        context.fillRect(x - 2, 0, 4, height);
      }

      context.fillRect(width * count - 2, 0, 2, height);

      context.fillRect(0, 0, width * count, 5);
    }),
  );
}

/** The shadow a frame throws on its painting: along the top, and a little on the sides. */
export function frameShade() {
  const size = 256;

  return tileTexture(
    drawCanvas({ width: size, height: size }, context => {
      for (const { from, to, strength } of [
        { from: [0, 0], to: [0, 22], strength: 0.62 },
        { from: [0, 0], to: [8, 0], strength: 0.35 },
        { from: [size, 0], to: [size - 8, 0], strength: 0.35 },
      ]) {
        const shade = context.createLinearGradient(from[0], from[1], to[0], to[1]);

        shade.addColorStop(0, `rgba(10,6,4,${strength})`);

        shade.addColorStop(1, 'rgba(10,6,4,0)');

        context.fillStyle = shade;

        context.fillRect(0, 0, size, size);
      }
    }),
  );
}
