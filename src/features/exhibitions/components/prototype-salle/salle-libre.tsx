// PROTOTYPE, throwaway. Question: is a room with every notice, walked freely, worth having, and
// which way of moving feels right? Three variants of /prototype/salle, switched with ?variant=:
// A « Jeu vidéo » (first person), B « Visite guidée » (click where to go), C « Maquette » (from above).
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, BookOpenText, Hand, RotateCcw, RotateCw } from 'lucide-react';
import { type PointerEvent, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { artistNames } from '@/features/artworks/lib/artwork-display';
import { cn } from '@/lib/utils';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

import { PromenadeSheet } from '../promenade/promenade-sheet';
import { type Hall, type Notice, noticesFor, planHall } from './plan';
import { openVisit, type Pose, type Variant, type Visit } from './visit';

const VARIANTS = { A: 'Jeu vidéo', B: 'Visite guidée', C: 'Maquette' } as const;
const KEYS = ['A', 'B', 'C'] as const;

interface Overlay {
  hall: Hall;
  notices: Notice[];
  seen: Notice | undefined;
  visit: RefObject<Visit | null>;
  arrow: RefObject<SVGGElement | null>;
  isLocked: boolean;
  onOpen: () => void;
}

const asExhibition = (notices: readonly Notice[]) =>
  ({
    id: 'salle',
    title: 'Toutes les notices',
    cover: null,
    startText: null,
    endText: null,
    bibliography: null,
    status: 'published',
    publishedAt: null,
    items: notices.map(notice => ({ ...notice })),
  }) as unknown as Exhibition;

function Label({ notice, onOpen, hint }: { notice: Notice; onOpen: () => void; hint?: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="pointer-events-auto flex w-full max-w-md animate-in cursor-pointer items-center gap-4 rounded-2xl bg-background p-4 text-left text-foreground shadow-xl duration-300 outline-none fade-in-0 slide-in-from-bottom-4 focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{artistNames(notice.artists)}</span>
        <span className="work-title block text-xl/tight md:text-2xl/tight">{notice.title}</span>
        <span className="block text-sm text-muted-foreground">{[notice.year, /\d/u.test(notice.dimensions ?? '') && notice.dimensions].filter(Boolean).join(' · ')}</span>
      </span>
      {hint && <kbd className="rounded-md border px-2 py-1 text-sm max-md:hidden">{hint}</kbd>}
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <BookOpenText className="size-5" aria-hidden="true" />
      </span>
    </button>
  );
}

function Plan({ hall, seen, visit, arrow }: Overlay) {
  return (
    <svg
      viewBox={`${-hall.width / 2 - 40} -40 ${hall.width + 80} ${hall.depth + 80}`}
      className="pointer-events-auto absolute top-16 right-3 h-36 rounded-xl bg-background/85 p-1 shadow-md md:h-52"
      role="img"
      aria-label="Plan de la salle"
    >
      <rect x={-hall.width / 2} y={0} width={hall.width} height={hall.depth} className="fill-none stroke-foreground/50" strokeWidth={14} />
      {hall.partitions.map(({ x, ahead, width, depth }) => (
        <rect key={`${x} ${ahead}`} x={x - width / 2} y={hall.depth - ahead - depth / 2} width={width} height={depth} className="fill-foreground/40" />
      ))}
      {hall.hung.map(({ id, x, ahead, yaw }) => (
        <circle
          key={id}
          cx={x + Math.sin(yaw) * 45}
          cy={hall.depth - ahead + Math.cos(yaw) * 45}
          r={hall.width / 48}
          onClick={() => visit.current?.goTo(id)}
          className={cn('cursor-pointer', id === seen?.id ? 'fill-primary' : 'fill-foreground/35 hover:fill-primary')}
        />
      ))}
      <g ref={arrow}>
        <path d="M0 -80 L48 58 L0 30 L-48 58 Z" className="fill-primary" />
      </g>
    </svg>
  );
}

function Stick({ visit }: { visit: RefObject<Visit | null> }) {
  const [at, setAt] = useState({ x: 0, y: 0 });

  const move = (x: number, y: number) => {
    setAt({ x, y });

    visit.current?.push(x, y);
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      const { left, top, width } = event.currentTarget.getBoundingClientRect();
      const [x, y] = [(event.clientX - left) / (width / 2) - 1, (event.clientY - top) / (width / 2) - 1];
      const length = Math.max(1, Math.hypot(x, y));

      move(x / length, y / length);
    }
  };

  return (
    <div
      onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId);

        drag(event);
      }}
      onPointerMove={drag}
      onPointerUp={() => move(0, 0)}
      onPointerCancel={() => move(0, 0)}
      className="pointer-events-auto absolute bottom-32 left-5 size-28 touch-none rounded-full border-2 border-white/70 bg-black/20 pointer-fine:hidden"
    >
      <span
        className="absolute top-1/2 left-1/2 size-12 rounded-full bg-white/90 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${at.x * 32}px), calc(-50% + ${at.y * 32}px))` }}
      />
    </div>
  );
}

function Hint({ children }: { children: string }) {
  return <p className="rounded-full bg-black/60 px-4 py-2 text-center text-sm text-white">{children}</p>;
}

/** A: first person. ZQSD or a thumb stick to walk, the mouse or a finger to look, a plan in the corner. */
function VariantA(props: Overlay) {
  const { seen, visit, onOpen, isLocked } = props;
  const [hasTouch] = useState(() => matchMedia('(pointer: coarse)').matches);

  return (
    <>
      <Plan {...props} />
      <Stick visit={visit} />
      {isLocked && <span className="absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full bg-white shadow-[0_0_3px_#000]" />}
      <div className="absolute inset-x-4 bottom-20 flex flex-col items-center gap-3">
        {seen ? (
          <Label notice={seen} onOpen={onOpen} hint={isLocked ? 'Clic' : 'E'} />
        ) : (
          <Hint>
            {hasTouch
              ? 'Le rond pour marcher, glissez ailleurs pour regarder'
              : isLocked
                ? 'ZQSD pour marcher · Maj pour courir · Échap pour libérer la souris'
                : 'Cliquez pour prendre la vue à la souris · ZQSD ou flèches pour marcher'}
          </Hint>
        )}
      </div>
    </>
  );
}

/** B: click a painting to be taken in front of it, or the floor to go there. Every work in a strip. */
function VariantB({ notices, seen, visit, onOpen }: Overlay) {
  const index = notices.findIndex(({ id }) => id === seen?.id);
  const step = (by: number) => visit.current?.goTo(notices[(Math.max(index, by > 0 ? -1 : 0) + by + notices.length) % notices.length].id);

  return (
    <div className="absolute inset-x-0 bottom-16 flex flex-col items-center gap-3">
      <div className="flex w-full max-w-xl items-center gap-2 px-3">
        <Button type="button" size="icon" shape="pill" className="pointer-events-auto" aria-label="Œuvre précédente" onClick={() => step(-1)}>
          <ArrowLeft />
        </Button>
        <div className="flex min-w-0 flex-1 justify-center">
          {seen ? <Label notice={seen} onOpen={onOpen} /> : <Hint>Cliquez une œuvre ou le sol pour y aller, glissez pour regarder</Hint>}
        </div>
        <Button type="button" size="icon" shape="pill" className="pointer-events-auto" aria-label="Œuvre suivante" onClick={() => step(1)}>
          <ArrowRight />
        </Button>
      </div>
      <ul className="pointer-events-auto flex max-w-full gap-2 overflow-x-auto px-3 pb-1">
        {notices.map(({ id, title, image }) => (
          <li key={id} className="shrink-0">
            <button
              type="button"
              aria-label={title}
              onClick={() => visit.current?.goTo(id)}
              className={cn('block h-14 cursor-pointer overflow-hidden rounded-md border-2 shadow-md', id === seen?.id ? 'border-primary' : 'border-white/80 hover:border-primary')}
            >
              <img src={image.url} alt="" loading="lazy" className="h-full w-auto" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** C: the room as a model, seen from above, with a visitor to walk around in it. */
function VariantC({ seen, visit, onOpen }: Overlay) {
  return (
    <>
      <div className="absolute top-16 right-3 flex gap-2">
        {([[-1, RotateCcw, 'gauche'], [1, RotateCw, 'droite']] as const).map(([by, Icon, side]) => (
          <Button key={side} type="button" size="icon" shape="pill" className="pointer-events-auto" aria-label={`Tourner la maquette à ${side}`} onClick={() => visit.current?.turnView((by * Math.PI) / 4)}>
            <Icon />
          </Button>
        ))}
      </div>
      {seen ? (
        <button
          type="button"
          onClick={onOpen}
          className="pointer-events-auto absolute inset-x-4 bottom-20 mx-auto flex max-w-md animate-in cursor-pointer gap-4 rounded-2xl bg-background p-3 text-left text-foreground shadow-xl fade-in-0 slide-in-from-bottom-4 md:inset-x-auto md:top-32 md:right-4 md:bottom-auto md:w-80 md:flex-col"
        >
          <img src={seen.image.url} alt="" className="max-h-28 max-w-2/5 rounded-lg object-contain md:max-h-80 md:max-w-full" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{artistNames(seen.artists)}</span>
            <span className="work-title block text-xl/tight">{seen.title}</span>
            <span className="block text-sm text-muted-foreground">{seen.year}</span>
            <span className="mt-2 block text-sm font-semibold text-primary">Lire la notice</span>
          </span>
        </button>
      ) : (
        <div className="absolute inset-x-4 bottom-20 flex justify-center">
          <Hint>Cliquez pour envoyer le visiteur, ou ZQSD · glissez pour tourner</Hint>
        </div>
      )}
    </>
  );
}

function Switcher({ variant, times, count, state }: { variant: Variant; times: number; count: number; state: RefObject<HTMLSpanElement | null> }) {
  const navigate = useNavigate({ from: '/prototype/salle' });

  const go = useCallback(
    (next: { variant?: Variant; times?: number }) => void navigate({ search: { variant, times, ...next }, replace: true }),
    [navigate, variant, times],
  );

  useEffect(() => {
    const onKey = ({ code }: KeyboardEvent) => {
      const next = KEYS[['Digit1', 'Digit2', 'Digit3'].indexOf(code)];

      if (next) {
        go({ variant: next });
      }
    };

    globalThis.addEventListener('keydown', onKey);

    return () => globalThis.removeEventListener('keydown', onKey);
  }, [go]);

  const cycle = (by: number) => go({ variant: KEYS[(KEYS.indexOf(variant) + by + KEYS.length) % KEYS.length] });

  return (
    <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black py-1 pr-3 pl-1 text-sm whitespace-nowrap text-white shadow-lg ring-2 ring-yellow-300">
      <button type="button" aria-label="Variante précédente" onClick={() => cycle(-1)} className="cursor-pointer rounded-full p-2 hover:bg-white/20">
        <ArrowLeft className="size-4" />
      </button>
      <b className="w-36 text-center">
        {variant} · {VARIANTS[variant]}
      </b>
      <button type="button" aria-label="Variante suivante" onClick={() => cycle(1)} className="cursor-pointer rounded-full p-2 hover:bg-white/20">
        <ArrowRight className="size-4" />
      </button>
      <button type="button" onClick={() => go({ times: times === 1 ? 4 : 1 })} className="cursor-pointer rounded-full bg-white/15 px-3 py-1 hover:bg-white/30">
        {count} œuvres
      </button>
      <span ref={state} className="ml-1 w-36 text-xs text-white/70 tabular-nums max-md:hidden" />
    </div>
  );
}

const OVERLAYS = { A: VariantA, B: VariantB, C: VariantC };

function Room({ variant, times }: { variant: Variant; times: number }) {
  const notices = useMemo(() => noticesFor(times), [times]);
  const hall = useMemo(() => planHall(notices), [notices]);
  const exhibition = useMemo(() => asExhibition(notices), [notices]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const visit = useRef<Visit | null>(null);
  const arrow = useRef<SVGGElement>(null);
  const state = useRef<HTMLSpanElement>(null);
  const [sight, setSight] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const Overlay = OVERLAYS[variant];

  useEffect(() => {
    if (!canvas.current) {
      return;
    }

    const onFrame = ({ x, ahead, yaw }: Pose, fps: number) => {
      arrow.current?.setAttribute('transform', `translate(${x} ${hall.depth - ahead}) rotate(${(-yaw * 180) / Math.PI})`);

      if (state.current) {
        state.current.textContent = `x ${(x / 150).toFixed(1)} · y ${(ahead / 150).toFixed(1)} m · ${Math.round(fps)} i/s`;
      }
    };

    const opening = openVisit({
      canvas: canvas.current,
      variant,
      hall,
      notices,
      onReady: () => setIsReady(true),
      onSight: setSight,
      onLock: setIsLocked,
      onFrame,
      onOpen: setOpened,
    });

    visit.current = opening;

    return () => opening.close();
  }, [variant, hall, notices]);

  useEffect(() => visit.current?.pause(opened !== null), [opened]);

  return (
    <div data-promenade="" className="fixed inset-0 overflow-hidden bg-room select-none">
      <canvas ref={canvas} className="absolute inset-0 size-full touch-none" />
      <div className={cn('pointer-events-none absolute inset-0 grid place-items-center bg-room text-room-foreground transition-opacity duration-700', isReady && 'opacity-0')}>
        <span className="flex items-center gap-2"><Hand className="size-5" /> Ouverture de la salle…</span>
      </div>
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto absolute top-3 left-3 rounded-full bg-background shadow-md">
          <Button asChild variant="outline" size="icon" shape="pill">
            <Link to="/artworks" aria-label="Toutes les notices">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <Overlay
          hall={hall}
          notices={notices}
          seen={notices.find(({ id }) => id === sight)}
          visit={visit}
          arrow={arrow}
          isLocked={isLocked}
          onOpen={() => setOpened(sight)}
        />
        <Switcher variant={variant} times={times} count={notices.length} state={state} />
      </div>
      <PromenadeSheet exhibition={exhibition} opened={opened} onClose={() => setOpened(null)} />
    </div>
  );
}

export function SalleLibre({ variant, times }: { variant: Variant; times: number }) {
  return <Room key={`${variant} ${times}`} variant={variant} times={times} />;
}
