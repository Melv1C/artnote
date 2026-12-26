// PROTOTYPE, throwaway: moves a visitor through the hall. One engine, three ways to steer it:
// A walks and looks like a first-person game, B goes where the visitor clicks, C is seen from above.
import { loadPanelFonts } from '../promenade/panel-canvas';
import type { createHallScene, View } from './hall-scene';
import { findWay, type Hall, type Hung, isFree, isHidden, nearestFree, type Notice, type Spot, START } from './plan';

export type Variant = 'A' | 'B' | 'C';

export interface Pose extends Spot {
  yaw: number;
}

interface Options {
  canvas: HTMLCanvasElement;
  variant: Variant;
  hall: Hall;
  notices: readonly Notice[];
  onReady: () => void;
  /** The painting the visitor is looking at */
  onSight: (id: string | null) => void;
  onLock: (isLocked: boolean) => void;
  onFrame: (pose: Pose, fps: number) => void;
  onOpen: (id: string) => void;
}

const WALK = 340;
const FULL_TURN = Math.PI * 2;

const wrap = (angle: number) => angle - FULL_TURN * Math.round(angle / FULL_TURN);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.ahead - b.ahead);

/** How far in front of a painting it is seen whole. */
function viewpoint({ x, ahead, yaw, width, height }: Hung, variant: Variant, aspect: number) {
  const tall = Math.tan(((aspect > 1 ? 56 : 70) * Math.PI) / 360) * 2;
  const fitting = Math.max((height * 2.15) / tall, (width * 1.3) / (tall * aspect));
  const distance = variant === 'C' ? 150 : clamp(fitting, 120, 600);

  return { x: x + Math.sin(yaw) * distance, ahead: ahead - Math.cos(yaw) * distance };
}

export function openVisit(options: Options) {
  const { canvas, variant, hall, notices } = options;
  const closing = new AbortController();
  const { signal } = closing;
  const keys = new Set<string>();
  const pose = { ...START, yaw: 0, pitch: 0 };
  const speed = { x: 0, ahead: 0 };
  const stick = { x: 0, y: 0 };
  const orbit = { azimuth: 0.55, look: { x: 0, ahead: hall.depth * 0.45 } as Spot };
  let way: Spot[] = [];
  let facing: Hung | null = null;
  let isPaused = false;
  let isDirty = true;
  let sight: string | null = null;
  let scene: ReturnType<typeof createHallScene> | null = null;
  let stride = 0;
  let last = 0;
  let fps = 60;

  const goTo = (id: string) => {
    const hung = hall.hung.find(each => each.id === id);

    if (hung) {
      way = findWay(hall, pose, viewpoint(hung, variant, canvas.clientWidth / canvas.clientHeight));

      facing = hung;
    }
  };

  const walkTo = (spot: Spot) => {
    way = findWay(hall, pose, spot);

    facing = null;
  };

  const slide = (dx: number, da: number) => {
    if (isFree(hall, { x: pose.x + dx, ahead: pose.ahead })) {
      pose.x += dx;
    }

    if (isFree(hall, { x: pose.x, ahead: pose.ahead + da })) {
      pose.ahead += da;
    }
  };

  const wantedMove = () => {
    const held = (...codes: string[]) => Number(codes.some(code => keys.has(code)));
    const turnsWithArrows = variant !== 'C';

    const forward = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') - stick.y;

    const right =
      held('KeyD', ...(turnsWithArrows ? [] : ['ArrowRight'])) -
      held('KeyA', ...(turnsWithArrows ? [] : ['ArrowLeft'])) +
      stick.x;

    const length = Math.max(1, Math.hypot(forward, right));
    const pace = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.1 : 1;

    return { forward: (forward / length) * pace, right: (right / length) * pace };
  };

  const steer = (dt: number) => {
    const { forward, right } = wantedMove();
    const heading = variant === 'C' ? orbit.azimuth : pose.yaw;

    if (forward !== 0 || right !== 0) {
      way = [];

      facing = null;
    }

    if (variant !== 'C') {
      const turn = Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'));

      if (turn !== 0) {
        pose.yaw += turn * 1.9 * dt;

        facing = null;
      }
    }

    const ease = 1 - Math.exp(-dt * 11);
    const wanted = {
      x: (right * Math.cos(heading) - forward * Math.sin(heading)) * WALK,
      ahead: (right * Math.sin(heading) + forward * Math.cos(heading)) * WALK,
    };

    speed.x += (wanted.x - speed.x) * ease;

    speed.ahead += (wanted.ahead - speed.ahead) * ease;

    if (way.length === 0 && Math.hypot(speed.x, speed.ahead) > 2) {
      slide(speed.x * dt, speed.ahead * dt);
    }
  };

  const follow = (dt: number) => {
    const [next] = way;

    if (!next) {
      return;
    }

    const rest = way.reduce((sum, spot, index) => sum + apart(spot, index ? way[index - 1] : pose), 0);
    const step = clamp(rest * 2.4, 40, variant === 'C' ? 460 : 620) * dt;
    const gap = apart(pose, next);

    if (gap <= step) {
      pose.x = next.x;

      pose.ahead = next.ahead;

      way.shift();
    } else {
      pose.x += ((next.x - pose.x) / gap) * step;

      pose.ahead += ((next.ahead - pose.ahead) / gap) * step;
    }
  };

  const turnHead = (dt: number, from: Spot) => {
    const moved = { x: pose.x - from.x, ahead: pose.ahead - from.ahead };
    const isMoving = Math.hypot(moved.x, moved.ahead) > 0.2;
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);

    if (variant === 'C') {
      const wanted = isMoving ? Math.atan2(-moved.x, moved.ahead) : (facing?.yaw ?? pose.yaw);

      pose.yaw += wrap(wanted - pose.yaw) * ease(9);

      stride = isMoving ? stride + dt * 11 : 0;

      const isBig = hall.width > 2000;
      const near = isBig ? 0.85 : 0.35;
      const target = { x: pose.x * near, ahead: pose.ahead * near + (hall.depth / 2) * (1 - near) };

      orbit.look = {
        x: orbit.look.x + (target.x - orbit.look.x) * ease(4),
        ahead: orbit.look.ahead + (target.ahead - orbit.look.ahead) * ease(4),
      };
    } else if (facing) {
      const isNear = way.length === 0 || apart(pose, way.at(-1) ?? pose) < 220;
      const [corner] = way;
      const aim = way.length > 1 && corner ? corner : facing;
      const towards = isNear ? facing.yaw : Math.atan2(-(aim.x - pose.x), aim.ahead - pose.ahead);

      pose.yaw += wrap(towards - pose.yaw) * ease(3.6);

      pose.pitch += (-0.17 - pose.pitch) * ease(3.6);
    }
  };

  const look = () => {
    let best: string | null = null;
    let least = Infinity;

    for (const hung of hall.hung) {
      const away = { x: hung.x - pose.x, ahead: hung.ahead - pose.ahead };
      const distance = Math.hypot(away.x, away.ahead);
      const infront = -(Math.sin(hung.yaw) * away.x - Math.cos(hung.yaw) * away.ahead);
      const off = Math.abs(wrap(Math.atan2(-away.x, away.ahead) - pose.yaw));
      const reach = variant === 'C' ? 290 : 620;
      const score = variant === 'C' ? distance : off * 900 + distance * 0.25;
      const isAimedAt = variant === 'C' || off < Math.max(0.2, Math.atan(hung.width / 2 / distance));

      if (distance < reach && infront > 30 && isAimedAt && score < least && !isHidden(hall.partitions, pose, { x: hung.x + Math.sin(hung.yaw) * 6, ahead: hung.ahead - Math.cos(hung.yaw) * 6 })) {
        best = hung.id;

        least = score;
      }
    }

    if (best !== sight) {
      sight = best;

      options.onSight(best);
    }
  };

  const viewNow = (): View => {
    if (variant !== 'C') {
      return { kind: 'eyes', ...pose };
    }

    const aspect = canvas.clientWidth / canvas.clientHeight;

    return {
      kind: 'above',
      ...pose,
      ...orbit,
      reach: aspect > 1 ? 4100 : 5600,
      bob: Math.abs(Math.sin(stride)) * 7,
    };
  };

  const frame = (now: number) => {
    if (signal.aborted) {
      return;
    }

    requestAnimationFrame(frame);

    const dt = Math.min(0.05, (now - last) / 1000);

    fps += ((dt > 0 ? 1 / dt : 60) - fps) * 0.05;

    last = now;

    const before = JSON.stringify([pose, orbit]);
    const from = { x: pose.x, ahead: pose.ahead };

    if (!isPaused) {
      steer(dt);

      follow(dt);

      turnHead(dt, from);
    }

    if (scene && (isDirty || JSON.stringify([pose, orbit]) !== before)) {
      isDirty = false;

      look();

      scene.render(viewNow());

      options.onFrame(pose, fps);
    }
  };

  const redraw = () => {
    isDirty = true;
  };

  const turnBy = (dx: number, dy: number, rate: number) => {
    facing = way.length > 0 ? facing : null;

    redraw();

    if (variant === 'C') {
      orbit.azimuth -= dx * rate;
    } else {
      pose.yaw += dx * rate;

      pose.pitch = clamp(pose.pitch + dy * rate, -0.9, 0.9);
    }
  };

  const listen = () => {
    let grip: { id: number; x: number; y: number; moved: number } | null = null;
    const isLocked = () => document.pointerLockElement === canvas;

    const at = (event: PointerEvent) => {
      const { left, top } = canvas.getBoundingClientRect();

      return [event.clientX - left, event.clientY - top] as const;
    };

    const tap = (event: PointerEvent) => {
      if (isLocked()) {
        if (sight) {
          options.onOpen(sight);
        }

        return;
      }

      const hit = scene?.pick(...at(event));

      if (variant === 'A') {
        if (event.pointerType === 'mouse') {
          // WARNING: browsers refuse a lock just after an Escape: the drag still turns the head
          Promise.resolve(canvas.requestPointerLock()).catch(() => null);
        } else if (hit?.id && hit.id === sight) {
          options.onOpen(hit.id);
        }
      } else if (hit?.id) {
        if (hit.id === sight && way.length === 0) {
          options.onOpen(hit.id);
        } else {
          goTo(hit.id);
        }
      } else if (hit?.spot) {
        walkTo(nearestFree(hall, hit.spot));
      }
    };

    canvas.addEventListener('pointerdown', event => {
      if (!isLocked()) {
        grip = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };

        canvas.setPointerCapture(event.pointerId);
      }
    }, { signal });

    canvas.addEventListener('pointermove', event => {
      if (isLocked()) {
        turnBy(-event.movementX, -event.movementY, 0.0022);
      } else if (grip?.id === event.pointerId) {
        const [dx, dy] = [event.clientX - grip.x, event.clientY - grip.y];

        grip = { ...grip, x: event.clientX, y: event.clientY, moved: grip.moved + Math.hypot(dx, dy) };

        if (grip.moved > 6) {
          turnBy(dx, dy, event.pointerType === 'mouse' ? 0.003 : 0.0048);
        }
      } else if (variant !== 'A' && event.pointerType === 'mouse') {
        const hit = scene?.pick(...at(event));

        scene?.mark(hit?.spot ? nearestFree(hall, hit.spot) : null);

        canvas.style.cursor = hit?.id || hit?.spot ? 'pointer' : 'grab';

        redraw();
      }
    }, { signal });

    canvas.addEventListener('pointerup', event => {
      if (isLocked() || (grip && grip.moved <= 6)) {
        tap(event);
      }

      grip = null;
    }, { signal });

    canvas.addEventListener('pointercancel', () => {
      grip = null;
    }, { signal });

    document.addEventListener('pointerlockchange', () => options.onLock(isLocked()), { signal });

    globalThis.addEventListener('keydown', event => {
      if (isPaused || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if ((event.code === 'KeyE' || event.code === 'Enter') && sight && !(event.target instanceof HTMLButtonElement)) {
        options.onOpen(sight);
      }

      if (event.code.startsWith('Arrow')) {
        event.preventDefault();
      }

      keys.add(event.code);
    }, { signal });

    globalThis.addEventListener('keyup', event => keys.delete(event.code), { signal });

    globalThis.addEventListener('blur', () => keys.clear(), { signal });

    globalThis.addEventListener('resize', redraw, { signal });
  };

  const open = async () => {
    const [{ createHallScene: create }] = await Promise.all([import('./hall-scene'), loadPanelFonts()]);

    if (!signal.aborted) {
      scene = create(canvas, hall, notices, redraw);

      listen();

      options.onReady();

      requestAnimationFrame(frame);
    }
  };

  void open();

  return {
    goTo,
    push: (x: number, y: number) => Object.assign(stick, { x, y }),
    turnView: (by: number) => {
      orbit.azimuth += by;

      redraw();
    },
    pause: (paused: boolean) => {
      isPaused = paused;

      keys.clear();

      if (paused && document.pointerLockElement) {
        document.exitPointerLock();
      }
    },
    close: () => {
      closing.abort();

      if (document.pointerLockElement === canvas) {
        document.exitPointerLock();
      }

      scene?.close();
    },
  };
}

export type Visit = ReturnType<typeof openVisit>;
