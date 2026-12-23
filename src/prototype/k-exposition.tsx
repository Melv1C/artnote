/**
 * PROTOTYPE, throwaway. K, the chosen direction: an exposition is one big room to walk through.
 * Each painting and each text hangs on the wall in the writer's order. « Lecture » is today's page.
 */
import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowLeft, BookOpenText, Footprints, Plus } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { RichTextViewer } from '@/components/ui/rich-text-editor';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { artistNames } from '@/features/artworks/lib/artwork-display';
import { ExhibitionItemSection } from '@/features/exhibitions/components/exhibition-item';
import { cn } from '@/lib/utils';
import type { Exhibition } from '@/schemas/exhibition/exhibition';
import type { ExhibitionItem } from '@/schemas/exhibition/item';

import { drawBoard, loadBoardFonts } from './k-board';
import { FOCUS } from './mobile';
import { CM, createScene, DOOR, JAMB, KIND, LENS, STONE, TOP, EYE } from './scene';

type View = 'promenade' | 'lecture';

const VIEW_KEY = 'prototype-exposition-view';
export const INTRO = 'introduction';
export const END = 'conclusion';

const HALF = 300 * CM;
const WALL = '#756d86';
const PAPER = '#fbfaf7';

/** A panel is 330 px wide on the reader's screen once in front of it: 150 cm on the wall. */
const PANEL = { width: 330, world: 150 * CM, text: 19 };
const PANEL_AWAY = (PANEL.world * LENS) / PANEL.width;
const PANEL_SCALE = PANEL.world / PANEL.width;

/** Expositions know no dimensions: every painting gets about the same surface. */
function sizeOf({ image }: ExhibitionItem) {
  const ratio = image?.width && image.height ? image.width / image.height : 1.25;
  const side = 110 * CM;
  const shrink = Math.min(1, (170 * CM) / (side * Math.sqrt(ratio)), (150 * CM * Math.sqrt(ratio)) / side);

  return { w: side * Math.sqrt(ratio) * shrink, h: (side / Math.sqrt(ratio)) * shrink, ratio };
}

const isPainting = ({ title, image }: ExhibitionItem) => title !== null && image !== null;

interface Pose {
  x: number;
  z: number;
  /** Degrees */
  turn: number;
}

interface Step extends Pose {
  scroll: number;
  /** What the visitor stands in front of */
  stop?: string;
}

const ease = (t: number) => t * t * (3 - 2 * t);

function plan({ items, startText }: Exhibition) {
  const steps: Step[] = [{ scroll: 0, x: 0, z: -JAMB - 600, turn: 0 }];
  /** Where to scroll to stand in front of each stop */
  const stops = new Map<string, number>();
  let scroll = 0;
  const go = (by: number, step: Omit<Step, 'scroll'>) =>
    steps.push({ ...step, scroll: (scroll += by) });
  const stand = (id: string, pose: Pose, walk: number, stay: number) => {
    go(walk, { ...pose, stop: id });
    stops.set(id, scroll + stay / 2);
    go(stay, { ...pose, stop: id });
  };

  const introX = DOOR.half + 60 + PANEL.world / 2;
  if (startText) {
    stand(INTRO, { x: introX, z: -JAMB - PANEL_AWAY, turn: 0 }, 420, 420);
    go(360, { x: 0, z: -JAMB - 420, turn: 0 });
  }
  go(420, { x: 0, z: 60, turn: 0 });

  let side: -1 | 1 = -1;
  let at = 420;

  const hung = items.map((item, index) => {
    const painting = isPainting(item);
    const { w, h } = painting ? sizeOf(item) : { w: PANEL.world, h: 0 };
    const before = items.at(index - 1);

    if (index > 0 && before) {
      const width = isPainting(before) ? sizeOf(before).w : PANEL.world;
      // A text and the painting after it share a wall; each painting then sends us across the room
      const sameWall = !isPainting(before);
      const half = (width + w) / 2;
      if (!sameWall) {
        side = side === 1 ? -1 : 1;
        go(340, { x: 0, z: at + 110, turn: 0 });
      }
      at += sameWall ? half + 60 * CM : Math.max(240, half - 20);
    }

    const away = painting ? Math.max(w * 1.75, h * 1.5) : PANEL_AWAY;
    const x = side * (HALF - Math.min(away, HALF * 2 - 60));
    stand(item.id, { x, z: at, turn: side * 90 }, 520, painting ? 400 : 480);

    return { item, side, at };
  });

  const length = at + 620;
  go(420, { x: 0, z: at + 130, turn: 0 });
  stand(END, { x: 0, z: length - PANEL_AWAY, turn: 0 }, 360, 420);

  return { steps, stops, hung, introX, room: length, scroll };
}

type Plan = ReturnType<typeof plan>;

/** Paints the panels and builds the room. Returns the texts that go on beyond their panel. */
function furnish(
  scene: NonNullable<ReturnType<typeof createScene>>,
  { title, startText, endText }: Exhibition,
  { hung, introX, room }: Plan,
) {
  const cut = new Set<string>();

  const panel = (id: string, html: string, side: -1 | 0 | 1, x: number, z: number) => {
    const board = drawBoard(html, {
      width: PANEL.width, maxHeight: 500, size: PANEL.text, padding: 26, paper: PAPER,
    });
    if (board.cut) cut.add(id);
    scene.hang(
      side,
      { x, y: 0, z },
      { w: PANEL.world, h: board.height * PANEL_SCALE, thick: 3, edge: '#d9d5df', glow: side !== 0 },
      scene.board(board.canvas),
    );
  };

  scene.add(KIND.flat, [-HALF * 5, -EYE, -1400], [HALF * 10, 0, 0], [0, 0, 1400], '#cfcabd');
  scene.doorway(-JAMB, STONE, WALL, HALF * 4);
  scene.box(0, room, WALL);
  scene.add(KIND.wall, [-HALF, TOP, room], [HALF * 2, 0, 0], [0, -TOP - EYE, 0], WALL);

  // The title above the door, as large as it can be
  const name = document.createElement('p');
  name.textContent = title;
  const heading = [48, 42, 35, 28, 22]
    .map(size => drawBoard(name.outerHTML, { width: 390, maxHeight: 200, size, weight: 500, centred: true }))
    .find((board, index, all) => !board.cut || index === all.length - 1)!;
  scene.add(
    KIND.text, [-195, DOOR.top + 28 + heading.height, -JAMB - 1], [390, 0, 0], [0, -heading.height, 0],
    '#ffffff', scene.board(heading.canvas),
  );

  if (startText) panel(INTRO, startText, 0, introX, -JAMB);

  for (const { item, side, at } of hung) {
    if (isPainting(item)) {
      const { w, h, ratio } = sizeOf(item);
      scene.hang(side, { y: -6, z: at }, { w, h }, scene.picture(item.image?.url, ratio));
    } else {
      const own = document.createElement('h2');
      own.textContent = item.title;
      panel(item.id, `${item.title ? own.outerHTML : ''}${item.text ?? ''}`, side, 0, at);
    }
  }

  panel(END, endText ?? '<h2>Fin de l’exposition</h2>', 0, 0, room);

  return cut;
}

const button =
  'flex h-12 items-center gap-2 rounded-full bg-background px-6 font-medium text-foreground shadow-lg';

function Promenade({
  exhibition,
  start,
  onStop,
  onUnsupported,
}: {
  exhibition: Exhibition;
  /** The stop to begin at */
  start?: string;
  onStop: (id: string | undefined) => void;
  onUnsupported: () => void;
}) {
  const walk = useMemo(() => plan(exhibition), [exhibition]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const [stop, setStop] = useState<string>();
  const [begun, setBegun] = useState(false);
  const [cut, setCut] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  // Kept while its label slides away
  const [label, setLabel] = useState<ExhibitionItem>();

  useLayoutEffect(() => {
    globalThis.scrollTo({ top: (start && walk.stops.get(start)) || 0, behavior: 'instant' });
    // oxlint-disable-next-line -- only where the walk begins
  }, []);

  useEffect(() => {
    if (!canvas.current) return;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const { steps } = walk;
      const at = Math.min(Math.max(globalThis.scrollY, 0), walk.scroll);
      const next = Math.max(1, steps.findIndex(({ scroll }) => scroll >= at));
      const a = steps[next - 1];
      const b = steps[next];
      const t = ease((at - a.scroll) / Math.max(1, b.scroll - a.scroll));
      const mix = (key: keyof Pose) => a[key] + (b[key] - a[key]) * t;
      scene?.draw({ x: mix('x'), z: mix('z'), turn: (mix('turn') * Math.PI) / 180 });

      const near = a.stop === b.stop || t < 0.2 ? a.stop : t > 0.75 ? b.stop : undefined;
      setStop(near);
      setBegun(at > 60);
      onStop(near);
      if (line.current) line.current.style.scale = `${at / walk.scroll} 1`;
      const item = exhibition.items.find(({ id }) => id === near);
      if (item) setLabel(item);
    };

    const later = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const scene = createScene(canvas.current, HALF, later);

    if (!scene) {
      onUnsupported();

      return;
    }

    let gone = false;
    void loadBoardFonts().then(() => {
      if (gone) return;
      setCut(furnish(scene, exhibition, walk));
      later();
    });
    globalThis.addEventListener('scroll', later, { passive: true });
    globalThis.addEventListener('resize', later);

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      scene.destroy();
      globalThis.removeEventListener('scroll', later);
      globalThis.removeEventListener('resize', later);
    };
  }, [exhibition, walk, onStop, onUnsupported]);

  const painting = exhibition.items.find(item => item.id === stop && isPainting(item));
  const more = stop !== undefined && cut.has(stop);
  const item = exhibition.items.find(({ id }) => id === open);

  return (
    <div data-promenade style={{ height: `calc(${walk.scroll}px + 100svh)` }}>
      <h1 className="sr-only">{exhibition.title}</h1>
      <div className="sticky top-0 h-svh overflow-hidden bg-[#e4e0d6]">
        <canvas
          ref={canvas}
          aria-hidden="true"
          onClick={() => (painting || more) && stop && setOpen(stop)}
          className="absolute inset-0 size-full"
        />
        <span
          ref={line}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-10 h-1 origin-left bg-primary"
          style={{ scale: '0 1' }}
        />

        <p
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 font-medium text-[#241d33] transition-opacity duration-500',
            begun && 'opacity-0',
          )}
        >
          Faites défiler pour entrer
          <ArrowDown className="size-5 motion-safe:animate-bounce" />
        </p>

        {label && (
          <button
            type="button"
            inert={!painting}
            onClick={() => setOpen(label.id)}
            className={cn(
              'absolute inset-x-4 bottom-5 mx-auto flex max-w-md items-center gap-4 rounded-2xl bg-background p-4 text-left text-foreground shadow-xl transition-[translate,opacity] duration-500',
              !painting && 'pointer-events-none translate-y-10 opacity-0',
              FOCUS,
            )}
          >
            <span className="min-w-0 flex-1">
              {label.artists.length > 0 && (
                <span className="block text-sm font-semibold">{artistNames(label.artists)}</span>
              )}
              <span className="work-title block text-2xl/tight">{label.title}</span>
              {label.place && (
                <span className="block text-sm text-muted-foreground">{label.place.name}</span>
              )}
            </span>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Plus className="size-5" aria-hidden="true" />
              <span className="sr-only">Lire le texte</span>
            </span>
          </button>
        )}

        <div className="absolute inset-x-0 bottom-6 flex flex-wrap justify-center gap-2 px-4">
          {more && (
            <button type="button" onClick={() => setOpen(stop)} className={cn(button, FOCUS)}>
              Lire la suite
            </button>
          )}
          {stop === END && exhibition.bibliography && (
            <button
              type="button"
              onClick={() => setOpen('bibliographie')}
              className={cn(button, FOCUS)}
            >
              Bibliographie
            </button>
          )}
          {stop === END && (
            <Link to="/expositions" className={cn(button, FOCUS)}>
              Autres expositions
            </Link>
          )}
        </div>
      </div>

      <Sheet open={open !== null} onOpenChange={next => !next && setOpen(null)}>
        <SheetContent
          side="bottom"
          className="max-h-[88svh] gap-0 overflow-y-auto overscroll-contain px-5 pt-12 pb-10 [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center [&>button]:rounded-full"
        >
          <SheetTitle className="sr-only">
            {item?.title ?? exhibition.title}
          </SheetTitle>
          <SheetDescription className="sr-only">Le texte de l’exposition</SheetDescription>
          {item && <ExhibitionItemSection item={item} />}
          {open === INTRO && <RichTextViewer content={exhibition.startText} variant="reading" />}
          {open === END && <RichTextViewer content={exhibition.endText} variant="reading" />}
          {open === 'bibliographie' && (
            <>
              <h2 className="mb-3 font-serif text-2xl">Bibliographie</h2>
              <RichTextViewer content={exhibition.bibliography} variant="notes" />
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <div
      role="group"
      aria-label="Présentation"
      className="flex rounded-full border bg-background p-1 shadow-md"
    >
      {(
        [
          ['promenade', 'Promenade', Footprints],
          ['lecture', 'Lecture', BookOpenText],
        ] as const
      ).map(([value, name, Icon]) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          onClick={() => onChange(value)}
          className={cn(
            'flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground',
            FOCUS,
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  );
}

/** `lecture` is today's page; its sections carry the ids of the promenade's stops. */
export function ExpositionViews({
  exhibition,
  lecture,
}: {
  exhibition: Exhibition;
  lecture: ReactNode;
}) {
  // Unknown until the browser says what was chosen, and whether motion is welcome
  const [view, setView] = useState<View>();
  const [supported, setSupported] = useState(true);
  const stop = useRef<string>(undefined);

  useEffect(() => {
    const chosen = localStorage.getItem(VIEW_KEY);
    const still = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stop.current = decodeURIComponent(globalThis.location.hash.slice(1)) || undefined;
    setView(chosen === 'lecture' || chosen === 'promenade' ? chosen : still ? 'lecture' : 'promenade');
  }, []);

  const change = (next: View) => {
    if (next === view) return;

    if (next === 'promenade') {
      const line = globalThis.innerHeight * 0.4;
      stop.current = [INTRO, ...exhibition.items.map(({ id }) => id), END].findLast(id => {
        const section = document.getElementById(id);

        return section && section.getBoundingClientRect().top < line;
      });
    }

    localStorage.setItem(VIEW_KEY, next);
    setView(next);
  };

  // Lecture opens where the visitor stood
  useLayoutEffect(() => {
    if (view !== 'lecture') return;
    const section = stop.current && document.getElementById(stop.current);
    const hold = () => {
      // The header and the floating switch stay clear of it
      const top = section ? section.getBoundingClientRect().top + globalThis.scrollY - 128 : 0;
      globalThis.scrollTo({ top, behavior: 'instant' });
    };
    hold();

    // The texts take their height a moment later: hold the place until then, or until a touch
    const observer = new ResizeObserver(hold);
    const release = () => observer.disconnect();
    observer.observe(document.body);
    const timer = setTimeout(release, 1500);
    const touches = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    for (const touch of touches) globalThis.addEventListener(touch, release, { once: true });

    return () => {
      release();
      clearTimeout(timer);
      for (const touch of touches) globalThis.removeEventListener(touch, release);
    };
  }, [view]);

  const onStop = useCallback((id: string | undefined) => {
    if (id) stop.current = id;
    else if (globalThis.scrollY < 60) stop.current = undefined;
  }, []);

  const onUnsupported = useCallback(() => {
    setSupported(false);
    setView('lecture');
  }, []);

  if (!view) return <div data-promenade className="h-svh bg-[#e4e0d6]" />;

  if (view === 'lecture') {
    return (
      <>
        {supported && (
          <div className="pointer-events-none sticky top-[calc(var(--header-total)+0.5rem)] z-30 flex justify-center pt-2 *:pointer-events-auto">
            <ViewToggle view={view} onChange={change} />
          </div>
        )}
        {lecture}
      </>
    );
  }

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] *:pointer-events-auto">
        <Link
          to="/expositions"
          aria-label="Toutes les expositions"
          className={cn('grid size-11 place-items-center rounded-full border bg-background shadow-md', FOCUS)}
        >
          <ArrowLeft className="size-5" />
        </Link>
        <ViewToggle view={view} onChange={change} />
        <span className="size-11" />
      </div>
      <Promenade
        exhibition={exhibition}
        start={stop.current}
        onStop={onStop}
        onUnsupported={onUnsupported}
      />
    </>
  );
}
