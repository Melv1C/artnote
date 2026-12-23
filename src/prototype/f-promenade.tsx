/**
 * PROTOTYPE, throwaway. F. Promenade: scrolling walks through the rooms, one per museum, and the
 * visitor turns to each painting. 1.5 px is 1 cm: rooms, eye height and paintings are to scale.
 */
import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowRight, Map as Plan, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { cn } from '@/lib/utils';

import { CM, createMuseum, HALF, JAMB, type Room } from './f-museum';
import { FOCUS, MoreMenu } from './mobile';
import { byPlace, describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

const COLOURS = ['#5d7d74', '#6b829b', '#a97468', '#a88b51', '#786480'];

/** Where the visitor stands and looks at one point of the scroll. */
interface Step {
  scroll: number;
  z: number;
  x: number;
  turn: number;
  room: number;
  seen?: Notice;
}

const colourOf = (notice: Notice, all: Notice[]) =>
  COLOURS[byPlace(all).findIndex(({ place }) => place.id === notice.place?.id) % COLOURS.length] ??
  COLOURS[0];

function build(notices: Notice[]) {
  let depth = 0;
  let side: -1 | 1 = 1;

  const rooms = byPlace(notices).map(({ place, notices: works }, index): Room => {
    const from = depth;
    const hung = works.map((notice, i) => {
      side = side === 1 ? -1 : 1;

      return { notice, side, at: from + 360 + i * 330 };
    });
    const to = from + 360 + (works.length - 1) * 330 + 340;
    depth = to + JAMB;

    return {
      name: place.name,
      city: place.city ?? '',
      colour: COLOURS[index % COLOURS.length],
      from,
      to,
      hung,
    };
  });

  const steps: Step[] = [{ scroll: 0, z: -620, x: 0, turn: 0, room: -1 }];
  const starts: number[] = [];
  let scroll = 0;
  const go = (by: number, step: Omit<Step, 'scroll'>) => steps.push({ ...step, scroll: (scroll += by) });

  for (const [room, { from, to, hung }] of rooms.entries()) {
    go(520, { z: from + 30, x: 0, turn: 0, room });
    starts.push(scroll);

    for (const { notice, side: wall, at } of hung) {
      const width = notice.cm.w * CM;
      const height = notice.cm.h * CM;
      const distance = Math.min(HALF * 2 - 40, Math.max(width * 1.8, height * 1.45, 95));
      const facing = { z: at, x: wall * (HALF - distance), turn: wall * 90, room, seen: notice };
      go(520, facing);
      go(380, facing);
      go(360, { z: at + 120, x: 0, turn: 0, room });
    }

    if (room === rooms.length - 1) go(300, { z: to - 260, x: 0, turn: 0, room });
  }

  return { rooms, steps, starts, length: scroll };
}

const ease = (t: number) => t * t * (3 - 2 * t);
export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <Link
          to="/artworks"
          className={cn(
            'pointer-events-auto flex h-11 items-center gap-2 rounded-full bg-background/92 pr-5 pl-4 font-medium shadow-md',
            FOCUS,
          )}
        >
          <Plan className="size-5" />
          Plan
        </Link>
        <MoreMenu className="pointer-events-auto bg-background/92 shadow-md" />
      </header>
      <main id="contenu" className="[&:not(:has([data-full]))]:pt-16">
        {children}
      </main>
    </div>
  );
}

export function Home() {
  const notices = useAllNotices();
  const ids = notices.map(({ id }) => id).join();
  // oxlint-disable-next-line -- the notices only change with their ids
  const walk = useMemo(() => build(notices), [ids]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [place, setPlace] = useState<{ room: number; seen?: Notice; last?: Notice }>({ room: -1 });

  useEffect(() => {
    const wanted = Number(globalThis.location.hash.match(/salle-(\d+)/)?.[1]);
    if (wanted) globalThis.scrollTo(0, walk.starts[wanted - 1] ?? 0);

    let frame = 0;
    if (!canvas.current) return;
    const museum = createMuseum(canvas.current, walk.rooms, () => {
      frame ||= requestAnimationFrame(() => draw());
    });

    const draw = () => {
      frame = 0;
      const { steps } = walk;
      const at = Math.min(Math.max(globalThis.scrollY, 0), walk.length);
      const next = Math.max(1, steps.findIndex(step => step.scroll >= at));
      const a = steps[next - 1];
      const b = steps[next];
      const t = ease((at - a.scroll) / Math.max(1, b.scroll - a.scroll));
      const mix = (key: 'z' | 'x' | 'turn') => a[key] + (b[key] - a[key]) * t;

      museum.draw({ x: mix('x'), z: mix('z'), turn: (mix('turn') * Math.PI) / 180 });

      const near = t > 0.8 ? b : a;
      setPlace(previous =>
        previous.room === near.room && previous.seen?.id === near.seen?.id
          ? previous
          : { room: near.room, seen: near.seen, last: near.seen ?? previous.last },
      );
    };

    const onScroll = () => {
      frame ||= requestAnimationFrame(draw);
    };

    draw();
    globalThis.addEventListener('scroll', onScroll, { passive: true });
    globalThis.addEventListener('resize', onScroll);

    return () => {
      cancelAnimationFrame(frame);
      museum.destroy();
      globalThis.removeEventListener('scroll', onScroll);
      globalThis.removeEventListener('resize', onScroll);
    };
  }, [walk]);

  const { seen, last } = place;
  const room = walk.rooms[place.room];

  return (
    <div data-full style={{ height: `calc(${walk.length}px + 100svh)` }}>
      <h1 className="sr-only">ArtNote, la peinture dans tout son art</h1>
      <div className="sticky top-0 h-svh overflow-hidden bg-[#e4e0d6]">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />

        <p
          className={cn(
            'absolute inset-x-0 bottom-10 flex flex-col items-center gap-2 text-center font-medium text-[#26312e] transition-opacity duration-500',
            place.room !== -1 && 'opacity-0',
          )}
        >
          Faites défiler pour entrer
          <ArrowDown className="size-5 motion-safe:animate-bounce" />
        </p>

        <p
          className={cn(
            'absolute inset-x-6 bottom-10 text-center text-white transition-opacity duration-300 [text-shadow:0_1px_8px_rgb(0_0_0/.7)]',
            (seen ?? !room) && 'opacity-0',
          )}
        >
          <span className="block text-xl/tight font-medium">{room?.name}</span>
          {room?.city}
        </p>

        {last && (
          <NoticeLink
            notice={last}
            inert={!seen}
            className={cn(
              'absolute inset-x-4 bottom-6 flex items-center gap-4 bg-white p-4 text-[#17211f] shadow-xl transition-[translate,opacity] duration-500',
              !seen && 'pointer-events-none translate-y-10 opacity-0',
              FOCUS,
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{last.artist}</span>
              <span className="work-title block text-2xl/tight">{last.title}</span>
              <span className="block text-sm text-[#52625e]">
                {last.artwork.creationYear}
                {last.sizeKnown && `, ${last.artwork.dimensions}`}
              </span>
            </span>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#26312e] text-white">
              <ArrowRight className="size-5" />
            </span>
          </NoticeLink>
        )}
      </div>
    </div>
  );
}

/** The floor plan: the rooms one after the other, each painting on its wall. */
export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const all = useAllNotices();
  const { rooms } = build(all);
  const shown = new Set(notices.map(({ id }) => id));

  return (
    <div className="px-4 pb-16">
      <h1 className="mt-4 text-4xl font-semibold tracking-tight">Plan du musée</h1>
      <label className="relative mt-4 mb-8 block">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn('h-12 w-full rounded-full bg-card pr-4 pl-12 shadow-sm', FOCUS)}
        />
      </label>
      {notices.length === 0 && <Empty />}
      <ol>
        {rooms.map((room, index) => {
          const works = room.hung.filter(({ notice }) => shown.has(notice.id));
          if (works.length === 0) return null;

          return (
            <li key={room.name}>
              <section
                className="border-[6px] border-[#26312e] text-white"
                style={{ background: room.colour }}
              >
                <Link
                  to="/"
                  hash={`salle-${index + 1}`}
                  className={cn('flex items-center justify-between gap-3 px-4 pt-4 pb-2', FOCUS)}
                >
                  <h2 className="text-xl/tight font-semibold text-balance">{room.name}</h2>
                  <span className="shrink-0 text-sm underline underline-offset-4">Entrer</span>
                </Link>
                <ul className="space-y-2 pb-4">
                  {works.map(({ notice, side }) => (
                    <li key={notice.id}>
                      <NoticeLink
                        notice={notice}
                        className={cn(
                          'flex items-center gap-3',
                          side === 1 && 'flex-row-reverse text-right',
                          FOCUS,
                        )}
                      >
                        <Picture notice={notice} className="h-20 w-auto max-w-32 shadow-painting" />
                        <span>
                          <span className="work-title block text-lg/tight">{notice.title}</span>
                          <span className="text-sm">{notice.artist}</span>
                        </span>
                      </NoticeLink>
                    </li>
                  ))}
                </ul>
              </section>
              {/* The door to the next room */}
              {index < rooms.length - 1 && (
                <span
                  aria-hidden="true"
                  className="relative z-10 mx-auto -mt-1.5 -mb-px block h-2.5 w-20"
                  style={{ background: rooms[index + 1].colour }}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const all = useAllNotices();
  const museums = byPlace(all);
  const index = museums.findIndex(({ place }) => place.id === artwork.place?.id);
  const here = museums[index]?.notices ?? [];
  const next = here[here.findIndex(({ id }) => id === notice.id) + 1] ?? museums[index + 1]?.notices[0];
  const { viewer, text, openImage } = useViewer(artwork);

  return (
    <article data-full>
      <button
        type="button"
        onClick={() => openImage()}
        aria-label="Agrandir l’image"
        className={cn('grid h-[72svh] w-full cursor-zoom-in place-items-center px-6 pt-14 pb-24', FOCUS)}
        style={{
          background: `linear-gradient(transparent 82%, #e9e5dc 82% 83.5%, #b38b60 83.5%), radial-gradient(circle at 50% 42%, rgb(255 244 220 / .35), transparent 60%), ${colourOf(notice, all)}`,
        }}
      >
        <Picture notice={notice} eager className="max-h-[52svh] w-auto max-w-full shadow-painting" />
      </button>
      <div className="relative -mt-20 px-4">
        <header className="bg-card p-5 shadow-lg">
          <p className="font-medium">{notice.artist}</p>
          <h1 className="work-title text-3xl/tight">{artwork.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {[artwork.creationYear, artwork.medium, notice.sizeKnown && artwork.dimensions]
              .filter(Boolean)
              .join(', ')}
          </p>
          {artwork.place && <p className="text-sm text-muted-foreground">{artwork.place.name}</p>}
        </header>
        <div className="my-6 flex flex-wrap gap-2">
          {saveButton}
          <ShareButton title={artwork.title} text={artwork.title} />
        </div>
        {text()}
        {artwork.sources && (
          <details className="mt-8 border-t pt-4">
            <summary className="font-medium">Bibliographie</summary>
            <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
          </details>
        )}
      </div>
      <nav
        aria-label="Continuer la visite"
        className="mt-12 space-y-4 p-5 pb-12 text-white"
        style={{ background: next ? colourOf(next, all) : colourOf(notice, all) }}
      >
        {next && (
          <NoticeLink notice={next} className={cn('flex items-center gap-4', FOCUS)}>
            <Picture notice={next} className="h-28 w-auto max-w-36 shadow-painting" />
            <span className="flex-1">
              <span className="block text-sm">Le tableau suivant</span>
              <span className="work-title block text-2xl/tight">{next.title}</span>
            </span>
            <ArrowRight className="size-5" />
          </NoticeLink>
        )}
        <Link
          to="/"
          hash={`salle-${index + 1}`}
          className={cn('block text-center font-medium underline underline-offset-4', FOCUS)}
        >
          Retourner dans la salle
        </Link>
      </nav>
      {viewer}
    </article>
  );
}
