import { artistNames } from '@/features/artworks/lib/artwork-display';
import type { PanelLayout } from '@/features/exhibitions/lib/promenade/panel-layout';
import { PANEL } from '@/features/exhibitions/lib/promenade/room-size';
import { roomSurfaces, TITLE } from '@/features/exhibitions/lib/promenade/room-surfaces';
import { CONCLUSION, INTRODUCTION } from '@/features/exhibitions/lib/promenade/sections';
import { planWalk, type Walk } from '@/features/exhibitions/lib/promenade/walk';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

import { paintPanel, plainBlock, richTextBlocks, setPanel } from './panel-canvas';
import type { createRoomRenderer } from './room-renderer';

const PADDING = 26;
const TITLE_WIDTH = 390;
const LARGEST_IMAGE = 1400;
const NEAR = { behind: 3, ahead: 5 };

function setPanels({ startText, endText, items }: Exhibition) {
  const { width, maxHeight, text: size } = PANEL;

  const set = (blocks: ReturnType<typeof richTextBlocks>) =>
    setPanel(blocks, { width, maxHeight, padding: PADDING });

  const panels = new Map<string, PanelLayout>();

  if (startText) {
    panels.set(INTRODUCTION, set(richTextBlocks(startText, size)));
  }

  for (const { id, title, text, image, artists } of items) {
    if (title === null || !image) {
      const names = artistNames(artists);
      const heading = title ? [plainBlock(title, size * 1.45)] : [];
      const credit = names ? [plainBlock(names, size)] : [];

      panels.set(id, set([...heading, ...credit, ...richTextBlocks(text ?? '', size)]));
    }
  }

  panels.set(
    CONCLUSION,
    set(endText ? richTextBlocks(endText, size) : [plainBlock('Fin de l’exposition', size * 1.45)]),
  );

  return panels;
}

function setTitle(title: string) {
  const setAt = (size: number) =>
    setPanel([plainBlock(title, size)], { width: TITLE_WIDTH, maxHeight: 200, padding: 0 });

  const size = [48, 42, 35, 28].find(large => !setAt(large).cut);

  return setAt(size ?? 22);
}

async function loadPainting(url: string) {
  const image = new Image();

  image.crossOrigin = 'anonymous';

  image.src = url;

  await image.decode();

  const { naturalWidth, naturalHeight } = image;
  const scale = Math.min(1, LARGEST_IMAGE / Math.max(naturalWidth, naturalHeight));
  const canvas = document.createElement('canvas');

  canvas.width = Math.max(1, Math.round(naturalWidth * scale));

  canvas.height = Math.max(1, Math.round(naturalHeight * scale));

  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas;
}

function stopsNear({ stops }: Walk, scroll: number) {
  const next = stops.findIndex(stop => stop.scroll >= scroll);
  const index = next === -1 ? stops.length - 1 : next;

  return stops.slice(Math.max(0, index - NEAR.behind), index + NEAR.ahead + 1);
}

type Renderer = NonNullable<ReturnType<typeof createRoomRenderer>>;

function createHanger({
  renderer,
  exhibition: { items },
  panels,
  redraw,
}: {
  renderer: Renderer;
  exhibition: Exhibition;
  panels: ReadonlyMap<string, PanelLayout>;
  redraw: () => void;
}) {
  const images = new Map(items.map(({ id, image }) => [id, image?.url]));
  const hung = new Set<string>();

  const hangPainting = async (id: string, url: string) => {
    try {
      const painting = await loadPainting(url);

      if (hung.has(id)) {
        renderer.setTexture(id, painting);

        redraw();
      }
    } catch (error) {
      console.error('A painting could not be hung:', error);
    }
  };

  const hang = (id: string) => {
    const panel = panels.get(id);
    const url = images.get(id);

    hung.add(id);

    if (panel) {
      renderer.setTexture(id, paintPanel(panel, PANEL.width, PADDING));
    } else if (url) {
      void hangPainting(id, url);
    }
  };

  return (near: ReadonlySet<string>) => {
    for (const id of hung) {
      if (!near.has(id)) {
        hung.delete(id);

        renderer.dropTexture(id);
      }
    }

    for (const id of near) {
      if (!hung.has(id)) {
        hang(id);
      }
    }
  };
}

/**
 * Sets an exhibition's texts and hangs its room. Only what is near the reader keeps its image:
 * `hangNear` loads the stops around a scroll and forgets the others.
 */
export function furnishRoom(renderer: Renderer, exhibition: Exhibition, redraw: () => void) {
  const panels = setPanels(exhibition);
  const title = setTitle(exhibition.title);
  const heights = new Map([...panels].map(([id, { height }]) => [id, height * PANEL.scale]));
  const walk = planWalk(exhibition, heights);
  const hangOnly = createHanger({ renderer, exhibition, panels, redraw });

  renderer.setTexture(TITLE, paintPanel(title, TITLE_WIDTH));

  return {
    walk,
    surfaces: roomSurfaces(walk, { width: TITLE_WIDTH, height: title.height }),
    isCut: (id: string) => panels.get(id)?.cut === true,
    hangNear: (scroll: number) => {
      hangOnly(new Set(stopsNear(walk, scroll).map(({ id }) => id)));
    },
    empty: () => {
      hangOnly(new Set());
    },
  };
}
