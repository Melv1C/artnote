/** PROTOTYPE, throwaway. G. Cartes postales: a pile of cards, the painting in front, its story behind. */
import { Link } from '@tanstack/react-router';
import { Heart, Layers, LayoutGrid, RotateCw, Search } from 'lucide-react';
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { cn } from '@/lib/utils';

import { detailsOf } from './details';
import { Crop, FOCUS, MoreMenu, useDrag } from './mobile';
import { describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

/** The cards kept, in memory only: the real app has « Enregistrer » for this. */
let kept: readonly string[] = [];
const listeners = new Set<() => void>();
const NONE: readonly string[] = [];

const useKept = () =>
  useSyncExternalStore(
    listener => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    () => kept,
    () => NONE,
  );

const toggleKept = (id: string) => {
  kept = kept.includes(id) ? kept.filter(other => other !== id) : [...kept, id];
  for (const listener of listeners) listener();
};

export function Shell({ children }: { children: ReactNode }) {
  const tab =
    'flex h-12 flex-1 items-center justify-center gap-2 rounded-full font-medium data-[status=active]:bg-card data-[status=active]:shadow-sm';

  return (
    <div className="g-table min-h-dvh pb-24">
      <main id="contenu" className="pt-safe">
        {children}
      </main>
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 flex items-center gap-1 rounded-full bg-secondary p-1 shadow-lg"
      >
        <Link to="/" activeOptions={{ exact: true }} className={cn(tab, FOCUS)}>
          <Layers className="size-5" /> La pile
        </Link>
        <Link to="/artworks" className={cn(tab, FOCUS)}>
          <LayoutGrid className="size-5" /> L’album
        </Link>
        <MoreMenu />
      </nav>
    </div>
  );
}

function Stamp({ notice }: { notice: Notice }) {
  const detail = detailsOf(notice.id)[0];

  return (
    <span className="g-stamp block w-16 shrink-0 rotate-2 bg-white p-1.5">
      <span className="relative block aspect-square overflow-hidden">
        {detail && <Crop notice={notice} detail={detail} />}
      </span>
    </span>
  );
}

function Postmark({ notice }: { notice: Notice }) {
  const city = (notice.place?.city ?? 'Belgique').split('-').at(0) ?? '';

  return (
    <svg viewBox="0 0 150 80" aria-hidden="true" className="w-34 text-foreground/65">
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="40" cy="40" r="35" />
        <circle cx="40" cy="40" r="22" />
        <path d="M78 24q9-7 18 0t18 0 18 0 18 0M80 36q9-7 18 0t18 0 18 0 16 0M80 48q9-7 18 0t18 0 18 0 16 0M78 60q9-7 18 0t18 0 18 0 18 0" />
      </g>
      <path id={`arc-${notice.id}`} d="M13 40a27 27 0 0 1 54 0" fill="none" />
      <text fontSize="10" fontWeight="700" fill="currentColor" letterSpacing="1">
        <textPath href={`#arc-${notice.id}`} startOffset="50%" textAnchor="middle">
          {city}
        </textPath>
      </text>
      <text x="40" y="45" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor">
        {notice.year}
      </text>
    </svg>
  );
}

function Address({ notice }: { notice: Notice }) {
  const { artwork } = notice;

  return (
    <dl className="text-[1.05rem]/tight">
      {[
        ['Artiste', notice.artist],
        ['Date', artwork.creationYear],
        ['Technique', artwork.medium],
        ['À voir', artwork.place?.name],
      ].map(
        ([label, fact]) =>
          fact && (
            <div key={label} className="border-b border-foreground/25 pt-2 pb-1">
              <dt className="sr-only">{label}</dt>
              <dd>{fact}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

/** One card: the front takes the painting's shape, uncropped; the back is always a full card. */
function Card({ notice, flipped, blank }: { notice: Notice; flipped: boolean; blank?: boolean }) {
  return (
    <div className={cn('g-card size-full', flipped && 'g-flipped')}>
      <div className="g-face grid place-items-center" inert={flipped}>
        <div className="bg-card p-3 pb-2 shadow-lg">
          <Picture
            notice={notice}
            eager
            className={cn('max-h-[calc(100svh-22rem)] w-auto max-w-full', blank && 'invisible')}
            alt={notice.title}
          />
          <p
            className={cn(
              'w-0 min-w-full pt-2 text-center text-lg/tight text-balance italic',
              blank && 'invisible',
            )}
          >
            {notice.title}
            <span className="block font-sans text-sm not-italic">{notice.artist}</span>
          </p>
        </div>
      </div>
      <div className="g-face g-back flex flex-col bg-card p-5 shadow-lg" inert={!flipped}>
        <div className="-mt-1 flex items-start justify-between">
          <span className="mt-3 -mr-6 -rotate-6">
            <Postmark notice={notice} />
          </span>
          <Stamp notice={notice} />
        </div>
        <p className="mt-3 line-clamp-6 text-xl/snug">{notice.lead}</p>
        <div className="mt-auto">
          <Address notice={notice} />
        </div>
        <NoticeLink
          notice={notice}
          onPointerDown={event => event.stopPropagation()}
          className={cn(
            'mt-4 flex h-12 items-center justify-center rounded-full bg-primary font-sans text-lg font-medium text-primary-foreground',
            FOCUS,
          )}
        >
          Lire la suite
        </NoticeLink>
      </div>
    </div>
  );
}

export function Home() {
  const notices = useAllNotices();
  const keptIds = useKept();
  const [top, setTop] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [gone, setGone] = useState<{ index: number; side: number } | null>(null);
  const current = notices[top % notices.length];
  const isKept = keptIds.includes(current.id);

  const throwCard = (side: number) => {
    setGone({ index: top, side });
    setTop(top + 1);
    setFlipped(false);
    setTimeout(() => setGone(null), 420);
  };

  const drag = useDrag('x', distance => {
    if (Math.abs(distance) > 80) throwCard(Math.sign(distance));
    else if (Math.abs(distance) < 6) setFlipped(!flipped);
  });

  const round =
    'grid size-14 place-items-center rounded-full bg-card shadow-md active:scale-95 transition-transform';

  return (
    <div className="flex min-h-[calc(100svh-6rem)] flex-col px-5 pt-5">
      <header className="flex items-baseline justify-between">
        <h1 className="text-3xl font-medium">ArtNote</h1>
        <p className="font-sans text-muted-foreground">
          Carte {(top % notices.length) + 1} sur {notices.length}
        </p>
      </header>
      <div className="relative mx-auto my-6 w-full max-w-88 flex-1 [perspective:1400px]">
        {[3, 2, 1, 0, -1].map(depth => {
          const index = top + depth;
          if (depth === -1 && gone?.index !== index) return null;
          // Under the top card, blank cards of its shape: the next one shows once the hand moves.
          const blank = depth > 1;
          const notice = blank ? current : notices[index % notices.length];
          const lean = [0, 2.2, -2.6, 1.4][depth] ?? 0;
          const isTop = depth === 0;

          return (
            <div
              key={index}
              {...(isTop ? drag : {})}
              className={cn(
                'g-slot absolute inset-0 select-none',
                isTop && 'g-top cursor-grab',
                depth === 1 && 'g-next',
              )}
              aria-hidden={!isTop}
              inert={!isTop}
              style={
                {
                  ...(isTop ? drag.style : {}),
                  zIndex: 10 - depth,
                  '--lean': `${lean}deg`,
                  '--away': depth === -1 ? (gone?.side ?? 1) : 0,
                } as CSSProperties
              }
            >
              <Card notice={notice} flipped={isTop && flipped} blank={blank} />
            </div>
          );
        })}
      </div>
      <div className="mb-4 flex items-center justify-center gap-5">
        <button
          type="button"
          aria-pressed={isKept}
          aria-label="Garder dans l’album"
          onClick={() => toggleKept(current.id)}
          className={cn(round, FOCUS)}
        >
          <Heart className={cn('size-6', isKept && 'fill-primary text-primary')} />
        </button>
        <button
          type="button"
          onClick={() => setFlipped(!flipped)}
          className={cn(
            'flex h-14 items-center gap-2 rounded-full bg-primary px-6 font-sans text-lg font-medium text-primary-foreground shadow-md',
            FOCUS,
          )}
        >
          <RotateCw className="size-5" />
          {flipped ? 'Voir le tableau' : 'Retourner'}
        </button>
        <button
          type="button"
          aria-label="Carte suivante"
          onClick={() => throwCard(1)}
          className={cn(round, FOCUS)}
        >
          <Layers className="size-6" />
        </button>
      </div>
    </div>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const keptIds = useKept();
  const [onlyKept, setOnlyKept] = useState(false);
  const shown = onlyKept ? notices.filter(({ id }) => keptIds.includes(id)) : notices;

  return (
    <div className="px-5 pt-5">
      <h1 className="text-3xl font-medium">L’album</h1>
      <label className="relative mt-4 block font-sans">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn('h-12 w-full rounded-full bg-card pr-4 pl-12 text-lg shadow-sm', FOCUS)}
        />
      </label>
      <div role="group" aria-label="Cartes" className="mt-3 flex gap-2 font-sans">
        {([[false, 'Toutes'], [true, `Gardées (${keptIds.length})`]] as const).map(([mode, label]) => (
          <button
            key={String(mode)}
            type="button"
            aria-pressed={onlyKept === mode}
            onClick={() => setOnlyKept(mode)}
            className={cn('h-11 rounded-full px-5 aria-pressed:bg-secondary aria-pressed:font-bold', FOCUS)}
          >
            {label}
          </button>
        ))}
      </div>
      {onlyKept && shown.length === 0 && (
        <p className="py-16 text-center text-xl">
          Touchez le cœur d’une carte de la pile pour la ranger ici.
        </p>
      )}
      {!onlyKept && shown.length === 0 && <Empty />}
      <ul className="mt-5 columns-2 gap-4">
        {shown.map((notice, index) => (
          <li
            key={notice.id}
            className="mb-4 break-inside-avoid"
            style={{ rotate: `${[-0.8, 0.9, 0.5, -1.1][index % 4]}deg` }}
          >
            <NoticeLink notice={notice} className={cn('block bg-card p-2 shadow-md', FOCUS)}>
              <Picture notice={notice} className="w-full" />
              <span className="block pt-1.5 text-center text-base/tight italic">{notice.title}</span>
            </NoticeLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const all = useAllNotices();
  const next = all[(all.findIndex(({ id }) => id === notice.id) + 1) % all.length];
  const { viewer, text, openImage } = useViewer(artwork);

  return (
    <article className="px-4 pt-4">
      <button
        type="button"
        onClick={() => openImage()}
        aria-label="Agrandir l’image"
        className={cn('relative z-10 mx-auto block w-fit -rotate-1 bg-card p-2.5 shadow-lg', FOCUS)}
      >
        <Picture notice={notice} eager className="max-h-[52svh] w-auto max-w-full" />
      </button>
      <div className="-mt-10 rotate-0 bg-card px-5 pt-16 pb-8 shadow-lg">
        <div className="flex items-start justify-between">
          <span className="mt-3 -mr-6 -rotate-6">
            <Postmark notice={notice} />
          </span>
          <Stamp notice={notice} />
        </div>
        <h1 className="mt-4 text-4xl/[1.05] font-medium text-balance italic">{artwork.title}</h1>
        <div className="mt-3">
          <Address notice={notice} />
        </div>
        <div className="mt-8">{text()}</div>
        <p className="mt-8 text-right text-2xl italic">{artwork.writer.name}</p>
        {artwork.sources && (
          <details className="mt-8 border-t pt-4 font-sans">
            <summary className="text-lg font-medium">Bibliographie</summary>
            <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
          </details>
        )}
        <div className="mt-6 flex flex-wrap gap-2 font-sans">
          {saveButton}
          <ShareButton title={artwork.title} text={artwork.title} />
        </div>
      </div>
      <NoticeLink
        notice={next}
        className={cn('mx-auto mt-10 block w-56 rotate-2 bg-card p-2.5 text-center shadow-lg', FOCUS)}
      >
        <Picture notice={next} className="w-full" />
        <span className="block pt-2 font-sans text-sm">Carte suivante</span>
        <span className="block text-lg/tight italic">{next.title}</span>
      </NoticeLink>
      {viewer}
    </article>
  );
}
