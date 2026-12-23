import { PANEL } from '@/features/exhibitions/lib/promenade/room-size';
import { cameraAt, type Stop } from '@/features/exhibitions/lib/promenade/walk';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

import type { furnishRoom } from './furnish-room';
import { loadPanelFonts } from './panel-canvas';

const SMALLEST_TEXT = 13;

/** What the reader stands in front of, and whether its panel leaves some of its text to read. */
export interface Position {
  stop: Stop | undefined;
  unfinished: boolean;
  /** From 0 at the entrance to 1 at the end */
  progress: number;
}

interface Visit {
  canvas: HTMLCanvasElement;
  exhibition: Exhibition;
  onMove: (position: Position) => void;
  onOpen: () => void;
  onLost: () => void;
  onFail: () => void;
}

type Room = ReturnType<typeof furnishRoom>;

function positionIn({ walk, isCut }: Room, { stop, scale }: ReturnType<typeof cameraAt>) {
  const tooSmall = scale * PANEL.scale * PANEL.text < SMALLEST_TEXT;

  return {
    stop,
    unfinished: stop?.kind === 'panel' && (isCut(stop.id) || tooSmall),
    progress: Math.min(1, Math.max(0, globalThis.scrollY / walk.length)),
  } satisfies Position;
}

function oncePerFrame(draw: () => void, signal: AbortSignal) {
  let frame = 0;

  return () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;

      if (!signal.aborted) {
        draw();
      }
    });
  };
}

/**
 * Opens an exhibition's room on a canvas and walks through it as the page scrolls. Null where the
 * browser has no 3D. `onOpen`: the room is there to see; `onLost`: the browser took the canvas back;
 * `onFail`: the room could not be downloaded or built.
 */
export function openRoom({ canvas, exhibition, onMove, onOpen, onLost, onFail }: Visit) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });

  if (!context) {
    return null;
  }

  const closing = new AbortController();
  const { signal } = closing;
  let room: Room | null = null;

  const draw = () => {
    if (room) {
      const view = { width: canvas.clientWidth, height: canvas.clientHeight };
      const camera = cameraAt(room.walk, globalThis.scrollY, view);

      room.hangNear(globalThis.scrollY);

      room.draw(camera);

      onMove(positionIn(room, camera));
    }
  };

  const redraw = oncePerFrame(draw, signal);

  const open = async () => {
    try {
      const [furnishing] = await Promise.all([import('./furnish-room'), loadPanelFonts()]);

      if (!signal.aborted) {
        room = furnishing.furnishRoom({ canvas, context }, exhibition, redraw);

        draw();

        onOpen();
      }
    } catch (error) {
      console.error('The promenade could not open:', error);

      if (!signal.aborted) {
        onFail();
      }
    }
  };

  void open();

  globalThis.addEventListener('scroll', redraw, { passive: true, signal });

  globalThis.addEventListener('resize', redraw, { signal });

  canvas.addEventListener('webglcontextlost', onLost, { signal });

  return () => {
    closing.abort();

    room?.close();
  };
}
