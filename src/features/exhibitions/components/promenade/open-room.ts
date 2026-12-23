import { PANEL } from '@/features/exhibitions/lib/promenade/room-size';
import { cameraAt, type Stop } from '@/features/exhibitions/lib/promenade/walk';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

import { furnishRoom } from './furnish-room';
import { loadPanelFonts } from './panel-canvas';
import { createRoomRenderer } from './room-renderer';

const SMALLEST_TEXT = 13;

/** What the reader stands in front of, and whether its panel leaves some of its text to read. */
export interface Position {
  stop: Stop | undefined;
  unfinished: boolean;
  /** From 0 at the entrance to 1 at the end */
  progress: number;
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

/**
 * Opens an exhibition's room on a canvas and walks through it as the page scrolls. Null where the
 * browser has no 3D. `onLost`: the browser took the canvas back.
 */
export function openRoom({
  canvas,
  exhibition,
  onMove,
  onLost,
}: {
  canvas: HTMLCanvasElement;
  exhibition: Exhibition;
  onMove: (position: Position) => void;
  onLost: () => void;
}) {
  const renderer = createRoomRenderer(canvas);

  if (!renderer) {
    return null;
  }

  const closing = new AbortController();
  const { signal } = closing;
  let room: Room | null = null;
  let frame = 0;

  const draw = () => {
    frame = 0;

    if (room) {
      const view = { width: canvas.clientWidth, height: canvas.clientHeight };
      const camera = cameraAt(room.walk, globalThis.scrollY, view);

      room.hangNear(globalThis.scrollY);

      renderer.draw(room.surfaces, camera);

      onMove(positionIn(room, camera));
    }
  };

  const redraw = () => {
    frame ||= requestAnimationFrame(draw);
  };

  const open = async () => {
    await loadPanelFonts();

    if (!signal.aborted) {
      room = furnishRoom(renderer, exhibition, redraw);

      redraw();
    }
  };

  void open();

  globalThis.addEventListener('scroll', redraw, { passive: true, signal });

  globalThis.addEventListener('resize', redraw, { signal });

  canvas.addEventListener('webglcontextlost', onLost, { signal });

  return () => {
    closing.abort();

    cancelAnimationFrame(frame);

    room?.empty();

    renderer.destroy();
  };
}
