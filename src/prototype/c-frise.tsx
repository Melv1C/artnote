/** PROTOTYPE, throwaway. C. Frise: time is the navigation, and each century has its pigment. */
import { Link } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { SITE_NAV } from '@/components/layout/site-navigation';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { placeLocality } from '@/features/places/lib/place-display';
import { plural } from '@/lib/text/plural';
import { cn } from '@/lib/utils';

import { byYear, describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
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
const FOCUS = 'outline-none focus-visible:ring-4 focus-visible:ring-current';
const FLIP_AT = 77;
const century = (year: number) => Math.floor(year / 100) * 100;

const PIGMENTS: Record<number, string> = {
  1400: 'azurite',
  1500: 'jaune de plomb et d’étain',
  1600: 'vermillon',
  1700: 'bleu de Prusse',
  1800: 'vert émeraude',
  1900: 'violet de cobalt',
};

function byCentury(notices: Notice[]) {
  const groups = new Map<number, Notice[]>();

  for (const notice of [...notices].sort(byYear)) {
    const start = century(notice.year);
    groups.set(start, [...(groups.get(start) ?? []), notice]);
  }

  return [...groups];
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background pt-safe">
        <div className="flex h-(--header-height) flex-wrap content-center items-center justify-between gap-x-8 px-4 sm:px-8 md:flex-nowrap">
          <Link to="/" className={cn('c-wide text-xl font-extrabold tracking-tight', FOCUS)}>
            ArtNote
          </Link>
          <nav
            aria-label="Navigation principale"
            className="order-last w-full md:order-none md:w-auto md:flex-1"
          >
            <ul className="flex justify-between gap-5 md:justify-start md:gap-7">
              {NAV.map(item => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={cn(
                      'inline-block py-1.5 text-[0.95rem] whitespace-nowrap text-muted-foreground hover:text-foreground data-[status=active]:font-bold data-[status=active]:text-foreground',
                      FOCUS,
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <AccountControls />
        </div>
      </header>
      <main id="contenu" className="flex-1">
        {children}
      </main>
    </div>
  );
}

function Label({ notice }: { notice: Notice }) {
  return (
    <span className="block">
      <span className="block text-sm font-bold">{notice.artwork.creationYear}</span>
      <span className="work-title block text-xl/tight text-balance group-hover:underline">
        {notice.title}
      </span>
      <span className="block text-sm">{notice.artist}</span>
    </span>
  );
}

/** A hundred years from edge to edge: each painting stands at its year, over or under the line. */
function Century({ start, notices }: { start: number; notices: Notice[] }) {
  /** The share of the century a picture covers, to the left of its year near the right edge. */
  const extent = ({ year }: Notice) => (year - start > FLIP_AT ? [year - 23, year] : [year, year + 23]);
  const double = notices.some((notice, i) => i > 0 && extent(notice)[0] < extent(notices[i - 1])[1]);

  return (
    <section
      id={`s${start}`}
      data-century={start}
      aria-label={`Années ${start}`}
      className="c-field relative scroll-mt-14 overflow-hidden"
    >
      <div className="relative flex items-start justify-between gap-4 px-4 pt-6 sm:px-8">
        <h2 className="c-year -ml-[0.03em] text-[26vw] md:text-[13vw]">{start}</h2>
        <p className="text-right text-sm">Fond : {PIGMENTS[start]}, un pigment de ces années-là</p>
      </div>

      <ol className="relative space-y-10 px-4 pt-8 pb-14 md:hidden">
        {notices.map(notice => (
          <li key={notice.id}>
            <NoticeLink notice={notice} className={cn('group block space-y-3', FOCUS)}>
              <Picture notice={notice} className="max-h-[60svh] w-auto max-w-full" />
              <Label notice={notice} />
            </NoticeLink>
          </li>
        ))}
      </ol>

      <div
        className="relative mx-8 hidden md:block"
        style={{ height: double ? '49rem' : '26rem' }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 h-0.5 bg-current"
          style={{ top: double ? '50%' : 'calc(100% - 3.5rem)' }}
        >
          {Array.from({ length: 11 }, (_, i) => (
            <span
              key={i}
              className="absolute top-0 h-2 w-0.5 bg-current"
              style={{ left: `calc(${i * 10}% - ${i / 5}px)` }}
            >
              <span
                className={cn(
                  'absolute top-3 text-xs tabular-nums',
                  i === 10 ? 'right-0' : 'left-0',
                )}
              >
                {start + i * 10}
              </span>
            </span>
          ))}
        </div>
        <ol>
          {notices.map((notice, index) => {
            const below = double && index % 2 === 1;
            const at = notice.year - start;
            const flip = at > FLIP_AT;

            return (
              <li
                key={notice.id}
                className="absolute"
                style={
                  {
                    ...(flip ? { right: `${100 - at}%` } : { left: `${at}%` }),
                    ...(below
                      ? { top: 'calc(50% + 2.25rem)' }
                      : { bottom: double ? '50%' : '3.5rem' }),
                  } as CSSProperties
                }
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute w-0.5 bg-current',
                    flip ? 'right-0' : 'left-0',
                    below ? '-top-9 h-[calc(100%+2.25rem)]' : 'inset-y-0',
                  )}
                />
                <NoticeLink
                  notice={notice}
                  className={cn(
                    'group flex w-max max-w-[23vw] flex-col gap-2 px-4',
                    flip && 'items-end text-right',
                    !below && 'pb-4',
                    FOCUS,
                  )}
                >
                  <Picture
                    notice={notice}
                    eager={start < 1600}
                    className="h-auto max-h-[16rem] w-auto max-w-[21vw] transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <Label notice={notice} />
                </NoticeLink>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function Home() {
  const centuries = byCentury(useAllNotices());
  const years = centuries.flatMap(([, notices]) => notices.map(({ year }) => year));

  return (
    <>
      <section className="flex flex-col justify-between gap-6 px-4 py-8 sm:px-8 md:flex-row md:items-end md:py-12">
        <h1 className="c-wide max-w-[17ch] text-4xl/[1.02] font-extrabold tracking-tight md:text-6xl/[1]">
          La peinture dans tout son art, de {Math.min(...years)} à {Math.max(...years)}
        </h1>
        <nav aria-label="Aller à une époque" className="flex h-24 w-full md:w-[26rem]">
          {centuries.map(([start, notices]) => (
            <a
              key={start}
              href={`#s${start}`}
              data-century={start}
              className={cn(
                'c-field flex flex-col justify-end p-2 transition-[flex-grow] duration-300 hover:grow-[7]',
                FOCUS,
              )}
              style={{ flexGrow: notices.length + 1.5 }}
            >
              <span className="c-year text-3xl">{start}</span>
              <span className="sr-only">{plural(notices.length, 'notice')}</span>
            </a>
          ))}
        </nav>
      </section>
      {centuries.map(([start, notices]) => (
        <Century key={start} start={start} notices={notices} />
      ))}
    </>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const [only, setOnly] = useState<number | null>(null);
  const all = byCentury(useAllNotices());
  const rows = notices.filter(({ year }) => only === null || century(year) === only).sort(byYear);

  return (
    <div className="px-4 pt-8 pb-24 sm:px-8">
      <h1 className="c-wide text-4xl font-extrabold tracking-tight md:text-5xl">Notices</h1>
      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Rechercher une notice</span>
          <Search className="absolute top-3.5 left-0 size-5" />
          <input
            type="search"
            value={value}
            onChange={event => setValue(event.target.value)}
            placeholder="Œuvre, artiste, musée…"
            className="h-12 w-full border-b-2 border-foreground bg-transparent pl-8 text-lg outline-none focus:border-b-4"
          />
        </label>
        <div role="group" aria-label="Époque" className="flex">
          {all.map(([start]) => (
            <button
              key={start}
              type="button"
              data-century={start}
              aria-pressed={only === start}
              onClick={() => setOnly(only === start ? null : start)}
              className={cn(
                'c-field h-12 flex-1 px-4 transition-opacity md:flex-none',
                only !== null && only !== start && 'opacity-30',
                FOCUS,
              )}
            >
              <span className="c-year text-2xl">{start}</span>
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 && <Empty />}
      <ol className="mt-8">
        {rows.map(notice => (
          <li key={notice.id} data-century={century(notice.year)} className="border-b">
            <NoticeLink
              notice={notice}
              className={cn(
                'group grid grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center gap-4 py-3 transition-colors hover:bg-(--pigment) hover:text-(--ink) md:grid-cols-[9rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_9rem] md:gap-8 md:py-0',
                FOCUS,
              )}
            >
              <span className="c-year border-l-8 border-(--pigment) py-4 pl-3 text-4xl md:text-6xl">
                {notice.year}
              </span>
              <span>
                <span className="work-title block text-xl/tight md:text-2xl/tight">
                  {notice.title}
                </span>
                <span className="block text-sm md:hidden">{notice.artist}</span>
              </span>
              <span className="hidden font-semibold md:block">{notice.artist}</span>
              <span className="hidden text-sm opacity-80 md:block">{notice.place?.name}</span>
              <Picture notice={notice} className="h-20 w-full object-cover md:h-24" />
            </NoticeLink>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** "12 ans plus tôt": where another work stands from this one. */
function gap(from: Notice, to: Notice) {
  const years = to.year - from.year;

  if (years === 0) return 'La même année';

  return `${plural(Math.abs(years), 'an')} plus ${years > 0 ? 'tard' : 'tôt'}`;
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const { viewer, text, images, openImage } = useViewer(artwork);
  const all = [...useAllNotices()].sort(byYear);
  const at = all.findIndex(({ id }) => id === notice.id);
  const first = century(all[0].year);
  const span = century(all.at(-1)!.year) + 100 - first;
  const near = [all[at - 1], all[at + 1]].filter(Boolean);
  const { place } = artwork;

  return (
    <article data-century={century(notice.year)}>
      <header className="c-field relative overflow-hidden">
        <nav aria-label="Toutes les œuvres dans le temps" className="relative mx-4 h-16 sm:mx-8">
          <span aria-hidden="true" className="absolute inset-x-0 top-8 h-0.5 bg-current" />
          {all.map(other => (
            <NoticeLink
              key={other.id}
              notice={other}
              aria-label={`${other.artwork.creationYear}, ${other.title}`}
              title={`${other.artwork.creationYear}, ${other.title}`}
              aria-current={other.id === notice.id ? 'page' : undefined}
              className={cn(
                'absolute top-8 grid h-10 w-5 -translate-1/2 place-items-center before:h-4 before:w-1 before:bg-current hover:before:h-8 aria-[current]:before:h-10 aria-[current]:before:w-2',
                FOCUS,
              )}
              style={{ left: `${((other.year - first) / span) * 100}%` }}
            />
          ))}
        </nav>
        <div className="relative grid gap-8 px-4 pb-8 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:pb-12">
          <div className="flex flex-col justify-between gap-6">
            <p className="c-year -ml-[0.04em] text-[38vw] lg:text-[23vw]">{notice.year}</p>
            <div>
              <h1 className="c-wide text-3xl/[1.05] font-extrabold tracking-tight text-balance italic md:text-5xl/[1.02]">
                {artwork.title}
              </h1>
              <p className="mt-3 text-xl font-semibold">{notice.artist}</p>
              <p className="mt-1">
                {[artwork.creationYear, artwork.medium, notice.sizeKnown && artwork.dimensions]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openImage()}
            aria-label="Agrandir l’image"
            className={cn('cursor-zoom-in justify-self-center lg:justify-self-end', FOCUS)}
          >
            <Picture notice={notice} eager className="max-h-[74svh] w-auto max-w-full" />
          </button>
        </div>
      </header>

      <div className="grid gap-12 px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] lg:gap-24 lg:py-16">
        <div>
          <div className="mb-8 flex flex-wrap items-center gap-2">
            {saveButton}
            <ShareButton title={artwork.title} text={artwork.title} />
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => openImage(1)}
                className="px-2 text-sm font-semibold underline underline-offset-4"
              >
                {images.length} images
              </button>
            )}
            <p className="ml-auto text-sm text-muted-foreground">{notice.minutes} min de lecture</p>
          </div>
          {text()}
          {artwork.sources && (
            <section className="mt-12">
              <h2 className="c-wide text-xl font-extrabold">Bibliographie</h2>
              <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
            </section>
          )}
        </div>
        <aside className="space-y-10 lg:sticky lg:top-24 lg:max-w-sm lg:self-start">
          {near.map(other => (
            <NoticeLink
              key={other.id}
              notice={other}
              data-century={century(other.year)}
              className={cn('group block', FOCUS)}
            >
              <span className="c-field flex items-baseline justify-between px-3 pt-3 pb-1">
                <span className="c-year text-5xl">{other.year}</span>
                <span className="text-sm font-semibold">{gap(notice, other)}</span>
              </span>
              <Picture notice={other} className="h-40 w-full object-cover object-[50%_30%]" />
              <span className="work-title mt-2 block text-xl/tight group-hover:underline">
                {other.title}
              </span>
              <span className="block text-sm">{other.artist}</span>
            </NoticeLink>
          ))}
          {place && (
            <p className="border-t pt-4 text-sm">
              Aujourd’hui au{' '}
              <Link
                to="/carte"
                search={{ place: place.id }}
                className="font-semibold underline underline-offset-4"
              >
                {place.name}
              </Link>
              , {placeLocality(place)}
            </p>
          )}
        </aside>
      </div>
      {viewer}
    </article>
  );
}
