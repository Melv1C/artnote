import { loadPanelFonts } from '@/features/exhibitions/components/promenade/panel-canvas';
import { type Hall, planHall, type Spot } from '@/features/exhibitions/lib/hall/plan';
import { paintingInFront, step } from '@/features/exhibitions/lib/hall/step';
import {
  arrive,
  enter,
  goBefore,
  goTo,
  lookAround,
  type Visitor,
} from '@/features/exhibitions/lib/hall/visitor';
import { nearestFree } from '@/features/exhibitions/lib/hall/way';
import type { HallNotice } from '@/schemas/artwork/hall';

import { listenToKeys, listenToPointer } from './controls';
import type { buildHall } from './room/build-hall';

const LONGEST_STEP = 0.25;
const TURN = { mouse: 0.003, finger: 0.0048 };

interface Visit {
  canvas: HTMLCanvasElement;
  notices: readonly HallNotice[];
  /** The id of the notice to start in front of, else the visit starts at the entrance */
  start: string;
  onOpen: () => void;
  onWalk: () => void;
  /** The notice whose painting the visitor stands before, or null */
  onSight: (id: string | null) => void;
  /** Whether a notice is open over the room: the visitor stays still */
  isReading: () => boolean;
  /** The visitor points at the painting they already stand before */
  onRead: () => void;
  onLost: () => void;
  onFail: () => void;
}

type Room = ReturnType<typeof buildHall>;

function createVisitor({ canvas, start, isReading }: Visit, hall: Hall) {
  const stillness = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
  const paintings = new Map(hall.paintings.map(painting => [painting.id, painting]));
  const first = paintings.get(start);

  const sight = () => ({
    hall,
    view: { width: canvas.clientWidth, height: canvas.clientHeight },
  });

  let visitor = enter(sight());

  if (first) {
    visitor = arrive(goBefore(sight(), visitor, first));
  }

  const send = (next: Visitor) => {
    visitor = stillness.matches ? arrive(next) : next;
  };

  return {
    walk: (moment: Parameters<typeof step>[2]) => {
      if (!isReading()) {
        visitor = step(sight(), visitor, moment);
      }

      return visitor;
    },
    isBefore: (id: string) => paintingInFront(hall, visitor) === id,
    goBefore: (id: string) => {
      const painting = paintings.get(id);

      if (painting) {
        send(goBefore(sight(), visitor, painting));
      }
    },
    goTo: (spot: Spot) => {
      send(goTo(sight(), visitor, nearestFree(hall, spot)));
    },
    look: (turn: Parameters<typeof lookAround>[1]) => {
      visitor = lookAround(visitor, turn);
    },
    refit: () => {
      const { way, facing } = visitor;
      const { lens } = enter(sight());

      visitor =
        facing && way.length === 0
          ? arrive(goBefore(sight(), visitor, facing.painting))
          : { ...visitor, lens, wantedLens: lens };
    },
  };
}

interface Opened {
  hall: Hall;
  room: Room;
  visitor: ReturnType<typeof createVisitor>;
}

function letSteer(
  { canvas, onRead }: Visit,
  { hall, room, visitor, redraw }: Opened & { redraw: () => void },
  signal: AbortSignal,
) {
  const onTap = (at: Parameters<Room['pick']>[0]) => {
    const { painting, spot } = room.pick(at);

    if (painting && visitor.isBefore(painting)) {
      onRead();
    } else if (painting) {
      visitor.goBefore(painting);
    } else if (spot) {
      visitor.goTo(spot);
    }
  };

  const onHover = (at: Parameters<Room['pick']>[0]) => {
    const { painting, spot } = room.pick(at);

    room.mark(spot ? nearestFree(hall, spot) : null);

    canvas.style.cursor = painting || spot ? 'pointer' : 'grab';

    redraw();
  };

  const onDrag = ({ x, y }: { x: number; y: number }, isMouse: boolean) => {
    const by = isMouse ? TURN.mouse : TURN.finger;

    room.mark(null);

    visitor.look({ left: x * by, up: y * by });
  };

  const onResize = () => {
    visitor.refit();

    redraw();
  };

  listenToPointer(canvas, { onTap, onDrag, onHover }, signal);

  globalThis.addEventListener('resize', onResize, { signal });
}

function letVisit(visit: Visit, { hall, room, visitor }: Opened, signal: AbortSignal) {
  const { onWalk, onSight, isReading } = visit;
  const readKeys = listenToKeys(isReading, signal);
  let drawn: Visitor | null = null;
  let isStale = true;
  let last = performance.now();

  const redraw = () => {
    isStale = true;
  };

  const draw = (next: Visitor) => {
    if (drawn && (drawn.x !== next.x || drawn.ahead !== next.ahead)) {
      onWalk();
    }

    drawn = next;

    isStale = false;

    room.draw(next);

    onSight(paintingInFront(hall, next));
  };

  const frame = (now: number) => {
    if (signal.aborted) {
      return;
    }

    const seconds = Math.min(LONGEST_STEP, Math.max(0, now - last) / 1000);

    const next = visitor.walk({ move: readKeys(), seconds });

    last = now;

    if (isStale || next !== drawn) {
      draw(next);
    }

    requestAnimationFrame(frame);
  };

  letSteer(visit, { hall, room, visitor, redraw }, signal);

  frame(last);

  return redraw;
}

/**
 * Opens « La salle » on a canvas and lets the visitor walk in it. Null where the browser has no 3D.
 * `onOpen`: the room is there to see; `onLost`: the browser took the canvas back; `onFail`: the room
 * could not be downloaded or built.
 */
export function openHall(visit: Visit) {
  const { canvas, notices, onOpen, onLost, onFail } = visit;
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });

  if (!context) {
    return null;
  }

  const closing = new AbortController();
  const { signal } = closing;
  let room: Room | null = null;
  let redraw: (() => void) | null = null;

  const open = async () => {
    try {
      const [building] = await Promise.all([import('./room/build-hall'), loadPanelFonts()]);

      if (!signal.aborted) {
        const hall = planHall(notices);

        room = building.buildHall({
          canvas,
          context,
          hall,
          notices,
          redraw: () => redraw?.(),
        });

        redraw = letVisit(visit, { hall, room, visitor: createVisitor(visit, hall) }, signal);

        onOpen();
      }
    } catch (error) {
      console.error('The room could not open:', error);

      if (!signal.aborted) {
        onFail();
      }
    }
  };

  void open();

  canvas.addEventListener('webglcontextlost', onLost, { signal });

  return () => {
    closing.abort();

    room?.close();
  };
}
