/** PROTOTYPE, throwaway. E. Plein cadre: one painting per screen, the text comes over it. */
import { Link } from '@tanstack/react-router';
import { Expand, Eye, EyeOff, Search } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { SITE_NAV } from '@/components/layout/site-navigation';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { placeLocality } from '@/features/places/lib/place-display';
import { cn } from '@/lib/utils';

import { describe, useAllNotices, useNoticeSearch } from './notices';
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
const FOCUS = 'outline-none focus-visible:ring-3 focus-visible:ring-white';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh pb-tabbar md:pb-0">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-safe text-white *:pointer-events-auto">
        <div className="pointer-events-none grid h-(--header-height) grid-cols-[1fr_auto] items-center px-4 *:pointer-events-auto sm:px-6 md:grid-cols-[1fr_auto_1fr]">
          <Link
            to="/"
            className={cn(
              'justify-self-start font-serif text-2xl font-medium [text-shadow:0_1px_12px_rgb(0_0_0/0.6)]',
              FOCUS,
            )}
          >
            ArtNote
          </Link>
          <nav aria-label="Navigation principale" className="hidden md:block">
            <ul className="e-glass flex rounded-full p-1">
              {NAV.map(item => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={cn(
                      'flex h-9 items-center rounded-full px-4 text-sm font-medium hover:bg-white/15 data-[status=active]:bg-white data-[status=active]:text-[#1d1d1f]',
                      FOCUS,
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="on-color e-glass justify-self-end rounded-full p-1">
            <AccountControls theme={false} />
          </div>
        </div>
      </header>
      <main id="contenu" className="has-[[data-below-header]]:pt-0 [&:not(:has([data-full]))]:pt-(--header-total)">
        {children}
      </main>
      <nav
        aria-label="Navigation principale"
        className="e-glass fixed inset-x-0 bottom-0 z-40 pb-safe text-white md:hidden"
      >
        <ul className="flex h-(--tabbar-height)">
          {SITE_NAV.map(item => (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                activeOptions={{ exact: item.exact }}
                className="flex h-full flex-col items-center justify-center gap-1 text-[0.7rem] text-white/75 data-[status=active]:font-bold data-[status=active]:text-white"
              >
                <item.icon className="size-5" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function Home() {
  const notices = useAllNotices();
  const scroller = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  return (
    <div data-full className="relative">
      <h1 className="sr-only">ArtNote, la peinture dans tout son art</h1>
      <div
        ref={scroller}
        data-scroller
        onScroll={({ currentTarget }) =>
          setCurrent(Math.round(currentTarget.scrollTop / currentTarget.clientHeight))
        }
        className="no-scrollbar h-[calc(100dvh-var(--tabbar-height))] snap-y snap-mandatory overflow-y-auto overscroll-y-contain bg-black md:h-dvh"
      >
        {notices.map((notice, index) => (
          <section
            key={notice.id}
            aria-label={notice.title}
            className="relative flex h-full snap-start snap-always flex-col overflow-hidden text-white md:grid md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]"
          >
            <Picture notice={notice} eager={index < 2} className="e-ambient" />
            <NoticeLink
              notice={notice}
              tabIndex={-1}
              aria-hidden="true"
              className="relative flex min-h-0 flex-1 items-center justify-center pt-(--header-total) md:order-last md:py-20 md:pr-28"
            >
              <Picture
                notice={notice}
                eager={index < 2}
                className="max-h-full w-auto max-w-full object-contain shadow-2xl"
              />
            </NoticeLink>
            <div className="relative shrink-0 self-end p-5 pb-20 md:p-10 md:pr-4 md:pb-24">
              <p className="font-medium text-white/85">
                {notice.artist}
                {notice.artwork.creationYear && `, ${notice.artwork.creationYear.toLowerCase()}`}
              </p>
              <h2 className="work-title mt-1 text-4xl/[1.02] text-balance md:text-6xl/[1]">
                {notice.title}
              </h2>
              <p className="mt-4 line-clamp-3 text-white/85 md:line-clamp-5 md:text-lg/snug">
                {notice.lead}
              </p>
              <NoticeLink
                notice={notice}
                className={cn(
                  'mt-5 inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold text-[#1d1d1f] hover:bg-white/90',
                  FOCUS,
                )}
              >
                Lire la notice, {notice.minutes} min
              </NoticeLink>
            </div>
          </section>
        ))}
      </div>
      <nav
        aria-label="Aller à un tableau"
        className="absolute top-1/2 right-5 hidden -translate-y-1/2 flex-col gap-1.5 md:flex"
      >
        {notices.map((notice, index) => (
          <button
            key={notice.id}
            type="button"
            aria-label={notice.title}
            aria-current={index === current}
            onClick={() =>
              scroller.current?.scrollTo({
                top: index * scroller.current.clientHeight,
                behavior: 'smooth',
              })
            }
            className={cn(
              'h-10 w-14 overflow-hidden rounded-md opacity-60 transition-all hover:opacity-100 aria-[current=true]:h-16 aria-[current=true]:opacity-100 aria-[current=true]:ring-2 aria-[current=true]:ring-white',
              FOCUS,
            )}
          >
            <Picture notice={notice} eager className="size-full object-cover" />
          </button>
        ))}
      </nav>
    </div>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();

  return (
    <div data-full className="min-h-svh px-1 pt-(--header-total) pb-1">
      <h1 className="sr-only">Notices</h1>
      <label className="relative mx-auto my-4 block max-w-xl px-3">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-3.5 left-7 size-5 text-white/70" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn('h-12 w-full rounded-full bg-white/12 pr-5 pl-12 text-white', FOCUS)}
        />
      </label>
      {notices.length === 0 && <Empty />}
      {/* Rows fill the width whatever the proportions: nothing is cropped */}
      <ul className="flex flex-wrap gap-1 [--row:11rem] sm:[--row:17rem]">
        {notices.map(notice => (
          <li
            key={notice.id}
            style={{
              flexGrow: notice.ratio * 100,
              flexBasis: `calc(${notice.ratio} * var(--row))`,
              maxWidth: `calc(${notice.ratio} * var(--row) * 2.1)`,
            }}
          >
            <NoticeLink notice={notice} className={cn('group relative block', FOCUS)}>
              <Picture notice={notice} className="w-full" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3 pt-14 text-white transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                <span className="work-title block text-lg/tight sm:text-2xl/tight">
                  {notice.title}
                </span>
                <span className="block text-sm text-white/85">{notice.artist}</span>
              </span>
            </NoticeLink>
          </li>
        ))}
        <li aria-hidden="true" className="h-0 grow-[1000]" />
      </ul>
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const { viewer, text, openImage } = useViewer(artwork);
  const all = useAllNotices();
  const next = all[(all.findIndex(({ id }) => id === notice.id) + 1) % all.length];
  const [alone, setAlone] = useState(false);
  const [progress, setProgress] = useState(0);
  const { place } = artwork;
  const Icon = alone ? Eye : EyeOff;

  useEffect(() => {
    const onScroll = () => {
      const { scrollHeight, clientHeight, scrollTop } = document.documentElement;
      setProgress(scrollTop / Math.max(1, scrollHeight - clientHeight));
    };

    globalThis.addEventListener('scroll', onScroll, { passive: true });

    return () => globalThis.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <article data-full className="relative text-white">
      <div className="fixed inset-0 overflow-hidden bg-black">
        <Picture notice={notice} eager className="e-ambient" />
        <button
          type="button"
          onClick={() => openImage()}
          aria-label="Agrandir l’image"
          className={cn(
            'absolute inset-x-0 top-0 flex cursor-zoom-in items-center justify-center px-3 pt-(--header-total) transition-[right,height] duration-500 md:bottom-0 md:h-auto md:p-10 md:pt-20',
            alone ? 'h-dvh' : 'h-[52svh] md:right-[min(46%,42rem)]',
          )}
        >
          <Picture
            notice={notice}
            eager
            className="max-h-full w-auto max-w-full object-contain shadow-2xl"
          />
        </button>
      </div>

      <div
        className={cn(
          'pointer-events-none relative transition-[opacity,translate] duration-500 md:ml-auto md:w-[min(46%,42rem)]',
          alone && 'translate-y-16 opacity-0 md:translate-x-24 md:translate-y-0',
        )}
        inert={alone}
      >
        <div className="h-[52svh] md:h-0" />
        <div className="e-glass pointer-events-auto min-h-dvh rounded-t-3xl px-5 pt-8 pb-32 md:rounded-none md:px-12 md:pt-24">
          <p className="text-lg font-medium text-white/85">
            {[notice.artist, artwork.creationYear?.toLowerCase()].filter(Boolean).join(', ')}
          </p>
          <h1 className="work-title mt-1 text-4xl/[1.02] text-balance md:text-6xl/[1]">
            {artwork.title}
          </h1>
          <p className="mt-4 text-white/80">
            {[artwork.medium, notice.sizeKnown && artwork.dimensions].filter(Boolean).join(', ')}
            {place && (
              <Link
                to="/carte"
                search={{ place: place.id }}
                className="mt-1 block underline underline-offset-4"
              >
                {[place.name, placeLocality(place)].filter(Boolean).join(', ')}
              </Link>
            )}
          </p>
          <div className="on-color mt-6 mb-10 flex flex-wrap gap-2">
            {saveButton}
            <ShareButton title={artwork.title} text={artwork.title} />
          </div>
          {text()}
          {artwork.sources && (
            <details className="mt-12">
              <summary className="cursor-pointer text-lg font-semibold">Bibliographie</summary>
              <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
            </details>
          )}
          <NoticeLink
            notice={next}
            className={cn('group relative mt-14 block overflow-hidden rounded-2xl', FOCUS)}
          >
            <Picture notice={next} className="aspect-16/9 w-full object-cover object-[50%_30%]" />
            <span className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 to-transparent p-5">
              <span className="text-sm">Tableau suivant</span>
              <span className="work-title text-3xl/tight group-hover:underline">{next.title}</span>
            </span>
          </NoticeLink>
        </div>
      </div>

      <div
        aria-hidden="true"
        className={cn(
          'e-glass fixed top-0 right-0 z-30 h-(--header-total) transition-opacity max-md:left-0 md:w-[min(46%,42rem)]',
          (alone || progress < 0.02) && 'opacity-0',
        )}
      />
      <div
        aria-hidden="true"
        className="fixed top-0 right-0 z-50 h-1 origin-left bg-white max-md:left-0 md:w-[min(46%,42rem)]"
        style={{ scale: `${progress} 1`, opacity: alone ? 0 : 1 }}
      />
      <div className="fixed bottom-6 left-6 z-30 hidden gap-2 md:flex">
        <button
          type="button"
          onClick={() => setAlone(!alone)}
          className={cn(
            'e-glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium',
            FOCUS,
          )}
        >
          <Icon className="size-4" />
          {alone ? 'Revoir le texte' : 'Seul avec le tableau'}
        </button>
        <button
          type="button"
          onClick={() => openImage()}
          aria-label="Agrandir l’image"
          className={cn('e-glass grid size-11 place-items-center rounded-full', FOCUS)}
        >
          <Expand className="size-4" />
        </button>
      </div>
      {viewer}
    </article>
  );
}
