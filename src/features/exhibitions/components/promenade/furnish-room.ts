import { artistNames } from '@/features/artworks/lib/artwork-display';
import type { PanelLayout } from '@/features/exhibitions/lib/promenade/panel-layout';
import { PANEL, TITLE_SIGN } from '@/features/exhibitions/lib/promenade/room-size';
import { CONCLUSION, INTRODUCTION } from '@/features/exhibitions/lib/promenade/sections';
import { planWalk, type Walk } from '@/features/exhibitions/lib/promenade/walk';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

import { paintPanel, plainBlock, richTextBlocks, setPanel, setTitle } from './panel-canvas';
import { createRoom, TITLE } from './room/create-room';

const PADDING = 26;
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

function createHanger({
  room,
  exhibition: { items },
  panels,
  redraw,
}: {
  room: ReturnType<typeof createRoom>;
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
        room.show(id, painting);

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
      room.show(id, paintPanel(panel, PANEL.width, PADDING));
    } else if (url) {
      void hangPainting(id, url);
    }
  };

  return (near: ReadonlySet<string>) => {
    for (const id of hung) {
      if (!near.has(id)) {
        hung.delete(id);

        room.show(id, null);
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
export function furnishRoom(
  surface: Parameters<typeof createRoom>[0],
  exhibition: Exhibition,
  redraw: () => void,
) {
  const panels = setPanels(exhibition);
  const title = setTitle(exhibition.title);
  const heights = new Map([...panels].map(([id, { height }]) => [id, height * PANEL.scale]));
  const walk = planWalk(exhibition, heights);
  const room = createRoom(surface, walk, title.height);
  const hangOnly = createHanger({ room, exhibition, panels, redraw });

  room.show(TITLE, paintPanel(title, TITLE_SIGN.width));

  return {
    walk,
    draw: room.draw,
    isCut: (id: string) => panels.get(id)?.cut === true,
    hangNear: (scroll: number) => {
      hangOnly(new Set(stopsNear(walk, scroll).map(({ id }) => id)));
    },
    close: () => {
      hangOnly(new Set());

      room.destroy();
    },
  };
}
