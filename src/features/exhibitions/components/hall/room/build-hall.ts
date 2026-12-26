import { WebGLRenderer } from 'three';

import { loadPainting } from '@/features/exhibitions/components/promenade/load-painting';
import { createHangings } from '@/features/exhibitions/components/promenade/room/hangings';
import { createMaterials } from '@/features/exhibitions/components/promenade/room/materials';
import { createStage, letDaylightIn } from '@/features/exhibitions/components/promenade/room/stage';
import type { Hall, Spot } from '@/features/exhibitions/lib/hall/plan';
import type { Visitor } from '@/features/exhibitions/lib/hall/visitor';
import type { HallNotice } from '@/schemas/artwork/hall';

import { buildHallCeiling } from './ceiling';
import { createEyes } from './eyes';
import { layHallFloor } from './floor';
import { hangNotices } from './hang-notices';
import { buildHallWalls } from './walls';

const LANES = 3;
const SHARPEST = 1400;
const PIXELS = 4600;

interface Options {
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  hall: Hall;
  notices: readonly HallNotice[];
  redraw: () => void;
}

function createLoader(
  { notices, redraw }: Pick<Options, 'notices' | 'redraw'>,
  show: (id: string, painting: HTMLCanvasElement) => void,
) {
  const closing = new AbortController();
  const waiting = [...notices];
  const largest = Math.min(SHARPEST, PIXELS / Math.sqrt(notices.length));

  const loadNext = async () => {
    const notice = waiting.shift();

    if (!notice || closing.signal.aborted) {
      return;
    }

    try {
      const painting = await loadPainting(notice.image.url, largest);

      if (!closing.signal.aborted) {
        show(notice.id, painting);

        redraw();
      }
    } catch (error) {
      console.error('A painting could not be hung:', error);
    }

    await loadNext();
  };

  for (let lane = 0; lane < LANES; lane += 1) {
    void loadNext();
  }

  return () => closing.abort();
}

/**
 * Builds « La salle » with Three.js, from the promenade's walls, frames, light and floor. The
 * paintings come a few at a time, smaller when there are many, to spare a phone's memory.
 */
export function buildHall({ canvas, context, hall, notices, redraw }: Options) {
  const renderer = new WebGLRenderer({ canvas, context });
  const stage = createStage();
  const materials = createMaterials(renderer, stage);
  const hangings = createHangings(stage, materials);

  letDaylightIn(stage);

  const walls = buildHallWalls(stage, materials, hall);
  const floor = layHallFloor(stage, materials, hall);

  buildHallCeiling(stage, materials, hall);

  const paintings = hangNotices(hangings, hall, notices);
  const eyes = createEyes({ renderer, stage, floor, walls, paintings });
  const stopLoading = createLoader({ notices, redraw }, hangings.show);

  return {
    draw: (visitor: Visitor) => {
      eyes.point(visitor);

      renderer.render(stage.scene, eyes.lens);
    },
    pick: eyes.pick,
    mark: (spot: Spot | null) => {
      eyes.mark(spot);
    },
    close: () => {
      stopLoading();

      hangings.clear();

      stage.clear();

      renderer.dispose();
    },
  };
}
