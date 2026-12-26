import type { Move } from '@/features/exhibitions/lib/hall/step';

const SLIP = 6;

const KEYS = new Map<string, Move>([
  ['KeyW', { forward: 1, right: 0 }],
  ['ArrowUp', { forward: 1, right: 0 }],
  ['KeyS', { forward: -1, right: 0 }],
  ['ArrowDown', { forward: -1, right: 0 }],
  ['KeyD', { forward: 0, right: 1 }],
  ['ArrowRight', { forward: 0, right: 1 }],
  ['KeyA', { forward: 0, right: -1 }],
  ['ArrowLeft', { forward: 0, right: -1 }],
]);

interface Point {
  x: number;
  y: number;
}

interface PointerUse {
  onTap: (at: Point) => void;
  onDrag: (by: Point, isMouse: boolean) => void;
  onHover: (at: Point) => void;
}

/**
 * Walks with the arrows and the keys where a QWERTY keyboard has WASD, ZQSD on an AZERTY one.
 * Leaves them alone while `isBusy`. Returns which way the held keys lead.
 */
export function listenToKeys(isBusy: () => boolean, signal: AbortSignal) {
  const held = new Set<string>();

  globalThis.addEventListener(
    'keydown',
    event => {
      if (isBusy() || !KEYS.has(event.code) || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      event.preventDefault();

      held.add(event.code);
    },
    { signal },
  );

  globalThis.addEventListener(
    'keyup',
    ({ code }) => {
      held.delete(code);
    },
    { signal },
  );

  globalThis.addEventListener('blur', () => held.clear(), { signal });

  return () => {
    const moves = [...held].flatMap(code => KEYS.get(code) ?? []);

    const lead = (way: keyof Move) => Math.sign(moves.reduce((sum, { [way]: by }) => sum + by, 0));

    return { forward: lead('forward'), right: lead('right') } satisfies Move;
  };
}

/** Tells a tap from a drag on the canvas, and where a mouse hovers. */
export function listenToPointer(
  canvas: HTMLCanvasElement,
  { onTap, onDrag, onHover }: PointerUse,
  signal: AbortSignal,
) {
  let grip: (Point & { id: number; moved: number }) | null = null;

  const listen = (
    type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
    react: (event: PointerEvent, at: Point) => void,
  ) => {
    canvas.addEventListener(
      type,
      event => {
        const { left, top } = canvas.getBoundingClientRect();

        react(event, { x: event.clientX - left, y: event.clientY - top });
      },
      { signal },
    );
  };

  listen('pointerdown', ({ isPrimary, button, pointerId }, at) => {
    if (isPrimary && button === 0) {
      grip = { id: pointerId, moved: 0, ...at };

      canvas.setPointerCapture(pointerId);
    }
  });

  listen('pointermove', ({ pointerId, pointerType }, at) => {
    if (grip?.id === pointerId) {
      const by = { x: at.x - grip.x, y: at.y - grip.y };

      grip = { ...grip, ...at, moved: grip.moved + Math.hypot(by.x, by.y) };

      if (grip.moved > SLIP) {
        onDrag(by, pointerType === 'mouse');
      }
    } else if (pointerType === 'mouse') {
      onHover(at);
    }
  });

  listen('pointerup', ({ pointerId }, at) => {
    if (grip?.id === pointerId) {
      if (grip.moved <= SLIP) {
        onTap(at);
      }

      grip = null;
    }
  });

  listen('pointercancel', () => {
    grip = null;
  });
}
