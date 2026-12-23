import type { Exhibition } from '@/schemas/exhibition/exhibition';
import type { ExhibitionItem } from '@/schemas/exhibition/item';

import { PANEL, ROOM } from './room-size';
import { CONCLUSION, INTRODUCTION } from './sections';

interface View {
  width: number;
  height: number;
}

interface Pose {
  x: number;
  z: number;
  turn: number;
}

/** A painting or a panel to stand in front of. `x` and `z` are its middle, `side` 0 a wall we face. */
export interface Stop {
  id: string;
  kind: 'painting' | 'panel';
  side: -1 | 0 | 1;
  x: number;
  z: number;
  width: number;
  height: number;
  /** Where the page is scrolled to in front of it */
  scroll: number;
}

interface Step {
  scroll: number;
  stop?: Stop;
  pose: (view: View) => Pose;
}

type Hung = Omit<Stop, 'scroll'>;

const PANEL_WIDTH = PANEL.width * PANEL.scale;
const PAINTING_SIDE = 165;
const LARGEST = { width: 255, height: 225 };
const TITLE_TOP = 363;

const lensOf = ({ width, height }: View) => Math.min((width * 4) / 3, height);

function distanceTo({ kind, width, height }: Hung, view: View) {
  const scale = Math.min(
    (view.width * 0.8) / width,
    Math.min(view.height * 0.62, view.height - 214) / height,
    kind === 'panel' ? 1.75 : Infinity,
  );

  return Math.min(Math.max(lensOf(view) / scale, 130), ROOM.half * 2 - 60);
}

function poseBefore(hung: Hung, view: View) {
  const distance = distanceTo(hung, view);

  return hung.side === 0
    ? { x: hung.x, z: hung.z - distance, turn: 0 }
    : { x: hung.side * (ROOM.half - distance), z: hung.z, turn: hung.side * 90 };
}

function paintingSize({ width, height }: { width: number | null; height: number | null }) {
  const root = Math.sqrt(width === null || height === null ? 1.25 : width / height);

  const side = Math.min(PAINTING_SIDE, LARGEST.width / root, LARGEST.height * root);

  return { width: side * root, height: side / root };
}

function hangItems(items: readonly ExhibitionItem[], panelHeight: (id: string) => number) {
  const hung: Hung[] = [];
  let side: -1 | 1 = -1;
  let z = 420;

  for (const { id, title, image } of items) {
    const isPainting = title !== null && image !== null;

    const size = isPainting ? paintingSize(image) : { width: PANEL_WIDTH, height: panelHeight(id) };

    const before = hung.at(-1);

    if (before) {
      const apart = (before.width + size.width) / 2;

      if (before.kind === 'panel') {
        z += apart + 90;
      } else {
        side = side === 1 ? -1 : 1;

        z += Math.max(240, apart - 20);
      }
    }

    hung.push({ id, kind: isPainting ? 'painting' : 'panel', side, x: 0, z, ...size });
  }

  return hung;
}

function createPath() {
  const steps: Step[] = [
    {
      scroll: 0,
      pose: view => ({
        x: 0,
        z:
          -ROOM.jamb -
          Math.max(
            600,
            (TITLE_TOP * lensOf(view)) / Math.max(view.height * 0.3, view.height / 2 - 107),
          ),
        turn: 0,
      }),
    },
  ];

  const stops: Stop[] = [];
  let scroll = 0;

  const goThrough = (by: number, x: number, z: number) => {
    scroll += by;

    steps.push({ scroll, pose: () => ({ x, z, turn: 0 }) });
  };

  const standBefore = (hung: Hung, { walk, stay }: { walk: number; stay: number }) => {
    const arrival = scroll + walk;
    const stop = { ...hung, scroll: arrival + stay / 2 };
    const pose = (view: View) => poseBefore(hung, view);

    scroll = arrival + stay;

    stops.push(stop);

    steps.push({ scroll: arrival, stop, pose }, { scroll, stop, pose });
  };

  return { steps, stops, goThrough, standBefore };
}

/**
 * The walk through an exhibition's room, driven by the page's scroll: the introduction beside the
 * door, the items on the side walls, the conclusion on the back wall. `panelHeights` are the
 * heights of the panels once their text is set; the scroll does not depend on them.
 */
export function planWalk(
  { items, startText }: Pick<Exhibition, 'items' | 'startText'>,
  panelHeights: ReadonlyMap<string, number> = new Map(),
) {
  const panelHeight = (id: string) => panelHeights.get(id) ?? PANEL.maxHeight * PANEL.scale;

  const facing = (id: string, x: number, z: number) =>
    ({ id, kind: 'panel', side: 0, x, z, width: PANEL_WIDTH, height: panelHeight(id) }) as const;

  const { steps, stops, goThrough, standBefore } = createPath();

  if (startText) {
    const x = ROOM.door.half + 60 + PANEL_WIDTH / 2;

    standBefore(facing(INTRODUCTION, x, -ROOM.jamb), { walk: 420, stay: 420 });

    goThrough(360, 0, -ROOM.jamb - 420);
  }

  goThrough(420, 0, 60);

  const hung = hangItems(items, panelHeight);

  for (const [index, item] of hung.entries()) {
    const before = hung.at(index - 1);

    if (index > 0 && before && before.side !== item.side) {
      goThrough(340, 0, before.z + 110);
    }

    standBefore(item, { walk: 520, stay: item.kind === 'painting' ? 400 : 480 });
  }

  const last = hung.at(-1)?.z ?? 60;
  const depth = last + 900;

  goThrough(420, 0, last + 60);

  standBefore(facing(CONCLUSION, 0, depth), { walk: 360, stay: 420 });

  return { steps, stops, depth, length: steps.at(-1)?.scroll ?? 0 };
}

export type Walk = ReturnType<typeof planWalk>;

/**
 * Where the reader stands and looks (`turn`, in degrees to the right) once the page is scrolled,
 * and the stop in front of them, seen at `scale` screen pixels per unit.
 */
export function cameraAt({ steps, length }: Walk, scroll: number, view: View) {
  const at = Math.min(Math.max(scroll, 0), length);

  const next = Math.max(
    1,
    steps.findIndex(step => step.scroll >= at),
  );

  const [from, to] = [steps[next - 1], steps[next]];
  const part = (at - from.scroll) / (to.scroll - from.scroll);
  const eased = part * part * (3 - 2 * part);
  const [start, end] = [from.pose(view), to.pose(view)];
  const between = (key: keyof Pose) => start[key] + (end[key] - start[key]) * eased;
  const near = eased < 0.2 || from.stop === to.stop ? from.stop : undefined;
  const stop = eased > 0.75 ? to.stop : near;
  const lens = lensOf(view);

  return {
    x: between('x'),
    z: between('z'),
    turn: between('turn'),
    lens,
    stop,
    scale: stop ? lens / distanceTo(stop, view) : 0,
  };
}

export type Camera = ReturnType<typeof cameraAt>;
