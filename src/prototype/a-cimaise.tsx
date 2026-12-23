/** PROTOTYPE, throwaway. A. Cimaise: paintings hung at their real relative size, at eye level. */
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { SITE_NAV } from '@/components/layout/site-navigation';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { placeLocality } from '@/features/places/lib/place-display';
import { cn } from '@/lib/utils';

import { describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  AccountControls,
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

const NAV = SITE_NAV.filter(item => item.tabBarOnly !== true);
const size = ({ cm }: Notice) => ({ '--w': cm.w, '--h': cm.h }) as CSSProperties;
const FOCUS = 'outline-none focus-visible:ring-4 focus-visible:ring-ring';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 bg-wall pt-safe text-white">
        <div className="flex h-(--header-height) flex-wrap content-center items-center justify-between gap-x-8 px-4 sm:px-8 md:flex-nowrap">
          <Link to="/" className={cn('text-2xl font-semibold tracking-tight', FOCUS)}>
            ArtNote
          </Link>
          <nav
            aria-label="Navigation principale"
            className="order-last w-full md:order-none md:w-auto md:flex-1"
          >
            <ul className="flex justify-between gap-6 md:justify-start">
              {NAV.map(item => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={cn(
                      'inline-block border-b-2 border-transparent py-1.5 text-[0.95rem] text-white/85 hover:text-white data-[status=active]:border-white data-[status=active]:text-white',
                      FOCUS,
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="on-color">
            <AccountControls />
          </div>
        </div>
      </header>
      <main id="contenu" className="flex-1">
        {children}
      </main>
      <footer className="bg-(--floor) px-4 pt-6 pb-24 text-sm text-white sm:px-8">
        ArtNote, des notices scientifiques sur la peinture dans les musées belges.{' '}
        <Link to="/confidentialite" className="underline underline-offset-4">
          Confidentialité
        </Link>
      </footer>
    </div>
  );
}

function Cartel({ notice, className }: { notice: Notice; className?: string }) {
  const { artwork } = notice;

  return (
    <div className={cn('bg-card p-3 text-[0.8125rem]/snug text-card-foreground shadow-md', className)}>
      <p className="font-semibold">{notice.artist}</p>
      <p className="work-title text-base/tight">{notice.title}</p>
      <p className="mt-1 text-muted-foreground">{artwork.creationYear}</p>
      <p className="text-muted-foreground">
        {notice.sizeKnown ? artwork.dimensions : 'Dimensions inconnues'}
      </p>
    </div>
  );
}

function Hung({ notice, eager }: { notice: Notice; eager?: boolean }) {
  return (
    <Picture
      notice={notice}
      eager={eager}
      className={cn(
        'a-hung max-w-none object-cover',
        !notice.sizeKnown && 'outline-2 outline-offset-4 outline-white/50 outline-dashed',
      )}
    />
  );
}

/** 170 cm tall, in a long coat, seen from behind: the scale everyone reads at once. */
function Visitor({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 170"
      aria-hidden="true"
      className={cn('pointer-events-none absolute text-[#0f1f1c]/55', className)}
      style={{ height: 'calc(170 * var(--cm))', top: 'calc(108 * var(--cm))' }}
      fill="currentColor"
    >
      <path d="M30 0c6.500 0 10 4.800 10 11.500 0 4-1.200 7.500-3.500 9.800.2 3 .8 4.700 3 5.700 5 2 9.500 3.500 11.500 9C54 47 55 68 53 84c-.4 3-2.500 4-4.500 3.500C49.500 100 51 112 52 122c-4 1.800-8 2.600-12 3l-1.500 36c1.500 2.500 4 4.500 5.500 6.500.8 1.300.2 2.500-1.500 2.500h-8c-1.500 0-2.300-.8-2.400-2.300L31 126h-2.500l-2.300 41.700c-.1 1.500-.9 2.300-2.400 2.300h-8c-1.700 0-2.300-1.200-1.500-2.500 1.500-2 4-4 5.500-6.500L18.500 125c-3.500-.4-7-1.200-10.500-3 1-10 2.500-22 3.500-34.500C9.500 88 7.400 87 7 84 5 68 6 47 9 36c2-5.500 6.500-7 11.500-9 2.200-1 2.800-2.700 3-5.700C21.200 19 20 15.500 20 11.500 20 4.800 23.500 0 30 0Z" />
    </svg>
  );
}

function Bench({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 45"
      aria-hidden="true"
      className={cn('pointer-events-none absolute', className)}
      style={{ height: 'calc(45 * var(--cm))', top: 'calc(236 * var(--cm))' }}
    >
      <path d="M12 12h7v33h-7zM141 12h7v33h-7z" fill="#20160c" />
      <rect width="160" height="13" rx="2" fill="#3b2a18" />
    </svg>
  );
}

export function Home() {
  const notices = useAllNotices();
  const wall = useRef<HTMLDivElement>(null);
  const walk = (by: number) =>
    wall.current?.scrollBy({ left: by * wall.current.clientWidth * 0.7, behavior: 'smooth' });

  return (
    <section aria-label="Les notices, accrochées à la même échelle" className="relative">
      <div ref={wall} className="a-scene no-scrollbar overflow-x-auto overflow-y-hidden">
        <div className="relative flex h-full w-max items-start gap-[calc(38*var(--cm))] px-4 sm:px-8">
          <div
            className="w-[min(62vw,34rem)] text-white"
            style={{ marginTop: 'calc(48 * var(--cm))' }}
          >
            <h1 className="text-4xl/[0.98] font-semibold tracking-tight sm:text-7xl/[0.95]">
              La peinture dans tout son art
            </h1>
            <p className="mt-5 max-w-md text-lg/snug text-white/90">
              {notices.length} tableaux des musées belges, accrochés ici à la même échelle.
              Approchez-vous de l’un d’eux pour lire son histoire.
            </p>
            <Link
              to="/artworks"
              className={cn(
                'mt-7 inline-flex h-12 items-center bg-white px-5 font-semibold text-[#17443d] hover:bg-white/90',
                FOCUS,
              )}
            >
              Voir toute la collection
            </Link>
          </div>
          {notices.map((notice, index) => (
            <div key={notice.id} className={cn('relative', index === 0 && 'mr-[calc(40*var(--cm))]')}>
              <NoticeLink
                notice={notice}
                style={size(notice)}
                className={cn('group flex items-start gap-4', FOCUS)}
              >
                <Hung notice={notice} eager={index < 4} />
                <Cartel
                  notice={notice}
                  className="a-label w-44 group-hover:outline-2 group-hover:outline-ring"
                />
              </NoticeLink>
              {index === 0 && <Visitor className="-right-[calc(52*var(--cm))]" />}
              {index % 4 === 2 && <Bench className="left-[8%]" />}
            </div>
          ))}
        </div>
      </div>
      <div className="absolute right-8 bottom-4 hidden gap-2 md:flex">
        {([[-1, 'Reculer', ArrowLeft], [1, 'Avancer', ArrowRight]] as const).map(
          ([by, label, Icon]) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={() => walk(by)}
              className={cn('grid size-12 place-items-center bg-white text-[#17443d] shadow-md', FOCUS)}
            >
              <Icon className="size-5" />
            </button>
          ),
        )}
      </div>
    </section>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const [real, setReal] = useState(true);

  return (
    <div className="min-h-svh bg-wall px-4 pt-8 pb-24 text-white sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">La collection</h1>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <label className="relative w-full sm:w-80">
            <span className="sr-only">Rechercher une notice</span>
            <Search className="absolute top-3.5 left-3 size-5 text-muted-foreground" />
            <input
              type="search"
              value={value}
              onChange={event => setValue(event.target.value)}
              placeholder="Œuvre, artiste, musée…"
              className={cn('h-12 w-full bg-card pr-3 pl-10 text-card-foreground', FOCUS)}
            />
          </label>
          <div role="group" aria-label="Taille des tableaux" className="flex bg-black/25 p-1">
            {([[true, 'Vraie taille'], [false, 'Même taille']] as const).map(([mode, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={real === mode}
                onClick={() => setReal(mode)}
                className={cn('h-10 px-3 text-sm aria-pressed:bg-white aria-pressed:text-[#17443d]', FOCUS)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {notices.length === 0 && <Empty />}
      <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-10 [--cm:0.95px] sm:gap-14 sm:[--cm:1.35px] lg:[--cm:1.9px]">
        {notices.map(notice => {
          const { w, h } = notice.cm;
          const scale = real ? 1 : 125 / Math.max(w, h);

          return (
            <li key={notice.id}>
              <NoticeLink notice={notice} className={cn('group flex flex-col items-center gap-4', FOCUS)}>
                <Picture
                  notice={notice}
                  style={{
                    width: `calc(${w * scale} * var(--cm))`,
                    height: `calc(${h * scale} * var(--cm))`,
                  }}
                  className={cn(
                    'max-w-none shadow-painting transition-[width,height] duration-700 ease-in-out',
                    real && !notice.sizeKnown && 'outline-2 outline-offset-4 outline-white/50 outline-dashed',
                  )}
                />
                <Cartel notice={notice} className="w-40 sm:w-48 group-hover:outline-2 group-hover:outline-ring" />
              </NoticeLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const all = useAllNotices();
  const at = all.findIndex(({ id }) => id === notice.id);
  const next = all[(at + 1) % all.length];
  const previous = all[(at - 1 + all.length) % all.length];
  const { viewer, text, images, openImage } = useViewer(artwork);
  const { place } = artwork;

  return (
    <article>
      <section aria-label="L’œuvre au mur" className="a-scene relative overflow-hidden">
        <div className="flex h-full items-start justify-center gap-[calc(60*var(--cm))]">
          <NoticeLink
            notice={previous}
            style={size(previous)}
            aria-label={`Tableau précédent : ${previous.title}`}
            className={cn('hidden shrink-0 opacity-45 transition-opacity hover:opacity-100 lg:block', FOCUS)}
          >
            <Hung notice={previous} />
          </NoticeLink>
          <div className="relative flex shrink-0 items-start gap-5" style={size(notice)}>
            <button
              type="button"
              onClick={() => openImage()}
              aria-label="Agrandir l’image"
              className={cn('cursor-zoom-in', FOCUS)}
            >
              <Hung notice={notice} eager />
            </button>
            <Cartel notice={notice} className="a-label hidden w-52 lg:block" />
            <Visitor className="right-[calc(100%+12*var(--cm))] max-lg:hidden" />
          </div>
          <NoticeLink
            notice={next}
            style={size(next)}
            aria-label={`Tableau suivant : ${next.title}`}
            className={cn('hidden shrink-0 opacity-45 transition-opacity hover:opacity-100 lg:block', FOCUS)}
          >
            <Hung notice={next} />
          </NoticeLink>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-8 lg:grid-cols-[17rem_minmax(0,40rem)] lg:gap-20 lg:py-20">
        <header className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div>
            <p className="font-semibold">{notice.artist}</p>
            <h1 className="work-title text-4xl/tight">{artwork.title}</h1>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-1">
            {(
              [
                ['Date', artwork.creationYear],
                ['Technique', artwork.medium],
                ['Dimensions', artwork.dimensions],
                ['À voir à', place && [place.name, placeLocality(place)].filter(Boolean).join(', ')],
              ] as const
            ).map(
              ([label, fact]) =>
                fact && (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium">{fact}</dd>
                  </div>
                ),
            )}
          </dl>
          <div className="flex flex-wrap gap-2">
            {saveButton}
            <ShareButton title={artwork.title} text={artwork.title} />
            {place && (
              <Link
                to="/carte"
                search={{ place: place.id }}
                className="inline-flex h-9 items-center text-sm font-medium text-primary underline underline-offset-4"
              >
                Voir le lieu sur la carte
              </Link>
            )}
          </div>
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => openImage(1)}
              className="text-sm font-medium text-primary underline underline-offset-4"
            >
              Voir les {images.length} images
            </button>
          )}
        </header>
        <div>
          <p className="mb-6 text-sm text-muted-foreground">{notice.minutes} minutes de lecture</p>
          {text()}
          {artwork.sources && (
            <section className="mt-12 border-t pt-8">
              <h2 className="text-xl font-semibold">Bibliographie</h2>
              <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
            </section>
          )}
          <NoticeLink
            notice={next}
            className={cn('group mt-14 flex items-center gap-6 bg-wall p-6 text-white', FOCUS)}
          >
            <Picture notice={next} className="max-h-32 w-auto max-w-[45%] shadow-painting" />
            <span>
              <span className="block text-sm text-white/80">Le tableau suivant sur le mur</span>
              <span className="work-title block text-2xl/tight group-hover:underline">
                {next.title}
              </span>
              <span className="block text-sm">{next.artist}</span>
            </span>
          </NoticeLink>
        </div>
      </div>
      {viewer}
    </article>
  );
}
