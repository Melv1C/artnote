/** PROTOTYPE, throwaway. D. Édition: the index stays open, and footnotes sit beside their call. */
import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { Menu, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { SITE_NAV } from '@/components/layout/site-navigation';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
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
const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring';
const plain = (text: string) => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase();

const lastName = ({ artwork }: Notice) => artwork.artists[0]?.artist.lastName ?? '';
const byArtist = (a: Notice, b: Notice) => lastName(a).localeCompare(lastName(b), 'fr');

function Index({ onPick }: { onPick?: () => void }) {
  const current = useParams({ strict: false }).artworkId;
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  const notices = useAllNotices()
    .sort(byArtist)
    .filter(({ title, artist, place }) =>
      plain(`${title} ${artist} ${place?.name}`).includes(plain(query)),
    );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, [role=dialog]'))
        return;

      if (event.key === '/') {
        event.preventDefault();
        input.current?.focus();
      }

      const step = { j: 1, k: -1 }[event.key];

      if (step && notices.length > 0) {
        const at = notices.findIndex(({ id }) => id === current);
        const next = notices[(at + step + notices.length) % notices.length];

        void navigate({ to: '/artworks/$artworkId/$slug', params: noticeParams(next.artwork) });
      }
    };

    globalThis.addEventListener('keydown', onKey);

    return () => globalThis.removeEventListener('keydown', onKey);
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <label className="mx-5 block">
        <span className="sr-only">Chercher dans l’index</span>
        <input
          ref={input}
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Chercher ( / )"
          className={cn('h-10 w-full border border-input bg-background px-3', FOCUS)}
        />
      </label>
      <ol className="mt-3 min-h-0 flex-1 overflow-y-auto px-2 pb-6">
        {notices.map(notice => (
          <li key={notice.id}>
            <NoticeLink
              notice={notice}
              onClick={onPick}
              aria-current={notice.id === current ? 'page' : undefined}
              className={cn(
                'block px-3 py-1.5 hover:bg-background aria-[current]:bg-background aria-[current]:py-3',
                FOCUS,
              )}
            >
              {notice.id === current && (
                <Picture notice={notice} eager className="mb-2 max-h-56 w-auto max-w-full" />
              )}
              <span
                className={cn('block leading-snug italic', notice.id === current && 'text-primary')}
              >
                {notice.title}
              </span>
              <span className="block text-sm/tight text-muted-foreground">
                {notice.artist}
              </span>
            </NoticeLink>
          </li>
        ))}
        {notices.length === 0 && <li className="px-3 py-2 text-muted-foreground">Rien à ce nom.</li>}
      </ol>
      <nav aria-label="Navigation principale" className="border-t border-(--sidebar-border) px-5 py-4">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
          {NAV.map(item => (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={onPick}
                activeOptions={{ exact: true }}
                className={cn('hover:underline data-[status=active]:text-primary', FOCUS)}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-3 -ml-2">
          <AccountControls />
        </div>
      </nav>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const logo = (
    <Link to="/" className={cn('text-2xl font-medium tracking-tight', FOCUS)}>
      ArtNote
    </Link>
  );

  return (
    <div className="bg-(--board) lg:grid lg:grid-cols-[19rem_minmax(0,1fr)]">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-(--board) px-4 lg:hidden">
        {logo}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn('inline-flex h-11 items-center gap-2 px-2', FOCUS)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
          Index
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-40 bg-(--board) pt-4 lg:hidden">
          <Index onPick={() => setOpen(false)} />
        </div>
      )}
      <aside className="sticky top-0 hidden h-dvh flex-col lg:flex">
        <div className="px-5 pt-5 pb-3">{logo}</div>
        <div className="min-h-0 flex-1">
          <Index />
        </div>
      </aside>
      <main id="contenu" className="min-h-dvh min-w-0 bg-background shadow-md">
        {children}
      </main>
    </div>
  );
}

const COLUMNS = [
  ['artist', 'Artiste'],
  ['title', 'Œuvre'],
  ['year', 'Date'],
] as const;

/** The catalogue as a table: the plate of the row under the pointer shows beside it. */
function Catalogue({ notices, sortable }: { notices: Notice[]; sortable?: boolean }) {
  const [shown, setShown] = useState<Notice>();
  const plate = shown ?? notices[0];
  const { sort = 'title', order = 'asc' } = useSearch({ strict: false });

  return (
    <div className="gap-12 xl:grid xl:grid-cols-[minmax(0,1fr)_20rem]">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-foreground">
            {COLUMNS.map(([key, label]) => (
              <th
                key={key}
                aria-sort={
                  sortable && sort === key
                    ? order === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
                className={cn('py-2 pr-4 font-medium', key === 'artist' && 'max-md:hidden')}
              >
                {sortable ? (
                  <Link
                    to="/artworks"
                    search={prev => ({
                      ...prev,
                      sort: key,
                      order: sort === key && order === 'asc' ? 'desc' : 'asc',
                    })}
                    className={cn('hover:text-primary', sort === key && 'text-primary', FOCUS)}
                  >
                    {label}
                    {sort === key && (order === 'asc' ? ' ↑' : ' ↓')}
                  </Link>
                ) : (
                  label
                )}
              </th>
            ))}
            <th className="py-2 font-medium max-lg:hidden">Lieu</th>
          </tr>
        </thead>
        <tbody>
          {notices.map(notice => (
            <tr
              key={notice.id}
              onPointerEnter={() => setShown(notice)}
              onFocus={() => setShown(notice)}
              className={cn('relative border-b align-baseline', plate === notice && 'xl:bg-muted')}
            >
              <td className="py-3 pr-4 max-md:hidden">{notice.artist}</td>
              <td className="py-3 pr-4">
                <NoticeLink
                  notice={notice}
                  className="text-lg/tight italic outline-none after:absolute after:inset-0 hover:text-primary focus-visible:after:ring-2 focus-visible:after:ring-ring"
                >
                  {notice.title}
                </NoticeLink>
                <span className="block text-sm text-muted-foreground md:hidden">
                  {notice.artist}
                </span>
              </td>
              <td className="py-3 pr-4">{notice.artwork.creationYear}</td>
              <td className="py-3 text-sm text-muted-foreground max-lg:hidden">
                {notice.place?.name}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {plate && (
        <figure className="sticky top-8 hidden self-start xl:block">
          <Picture notice={plate} eager className="max-h-[28rem] w-auto max-w-full" />
          <figcaption className="mt-3 text-sm text-muted-foreground">{plate.lead}</figcaption>
        </figure>
      )}
    </div>
  );
}

export function Home() {
  const [latest, ...others] = useAllNotices();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-12 lg:py-14">
      <p className="max-w-xl text-xl/snug">
        La peinture dans tout son art : l’histoire des tableaux des musées belges, avec ses sources.
      </p>
      <article className="mt-10 grid items-start gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-12">
        <NoticeLink notice={latest} tabIndex={-1} aria-hidden="true">
          <Picture notice={latest} eager className="w-full" />
        </NoticeLink>
        <div>
          <h1 className="text-4xl/[1.08] italic sm:text-5xl/[1.05]">{latest.title}</h1>
          <p className="mt-2 text-lg">
            {latest.artist}, {latest.artwork.creationYear?.toLowerCase()}
          </p>
          <p className="mt-6 line-clamp-[9] text-lg/relaxed">{latest.text}</p>
          <NoticeLink
            notice={latest}
            className={cn(
              'mt-4 inline-block text-lg text-primary underline underline-offset-4',
              FOCUS,
            )}
          >
            Lire la suite ({latest.minutes} min)
          </NoticeLink>
        </div>
      </article>
      <section className="mt-20">
        <h2 className="mb-4 text-3xl">Table des notices</h2>
        <Catalogue notices={others} />
      </section>
    </div>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-12 lg:py-14">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-4xl">Catalogue</h1>
        <label className="w-full sm:w-80">
          <span className="sr-only">Rechercher dans les textes</span>
          <input
            type="search"
            value={value}
            onChange={event => setValue(event.target.value)}
            placeholder="Chercher dans les textes…"
            className={cn('h-11 w-full border border-input bg-background px-3 text-lg', FOCUS)}
          />
        </label>
      </div>
      {notices.length === 0 ? <Empty /> : <Catalogue notices={notices} sortable />}
    </div>
  );
}

interface Note {
  number: string;
  html: string;
  top: number;
}

/** Moves each footnote beside its call on wide screens; on others, a tap on the call shows it. */
function MarginNotes({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const margin = useRef<HTMLOListElement>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const root = box.current;
    if (!root) return;

    const collect = () => {
      const texts = [...root.querySelectorAll('ol.footnotes > li')];
      const from = root.getBoundingClientRect().top;

      const found = [...root.querySelectorAll<HTMLElement>('a.footnote-ref')].map((call, index) => ({
        number: call.dataset.referenceNumber ?? String(index + 1),
        html: texts[index]?.innerHTML ?? '',
        top: call.getBoundingClientRect().top - from,
      }));

      setNotes(previous =>
        JSON.stringify(previous) === JSON.stringify(found) ? previous : found,
      );
    };

    const observer = new ResizeObserver(collect);
    observer.observe(root);
    collect();

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    let floor = 0;

    for (const [index, element] of [...(margin.current?.children ?? [])].entries()) {
      if (!(element instanceof HTMLElement)) continue;
      const top = Math.max(notes[index].top - 4, floor);
      element.style.top = `${top}px`;
      floor = top + element.offsetHeight + 10;
    }
  }, [notes]);

  const shown = notes.find(({ number }) => number === active);
  const callOf = (target: EventTarget) =>
    target instanceof Element ? target.closest<HTMLElement>('a.footnote-ref') : null;

  return (
    <div
      className="d-notes relative xl:grid xl:grid-cols-[minmax(0,36rem)_16rem] xl:gap-14"
      onClickCapture={event => {
        const call = callOf(event.target);
        if (!call) return;
        event.preventDefault();
        setActive(call.dataset.referenceNumber ?? null);
      }}
      onPointerOver={event => {
        const call = callOf(event.target);
        if (call && event.pointerType === 'mouse') setActive(call.dataset.referenceNumber ?? null);
      }}
    >
      <div ref={box}>{children}</div>
      <ol ref={margin} aria-label="Notes" className="relative hidden xl:block">
        {notes.map(({ number, html }) => (
          <li
            key={number}
            className={cn(
              'd-note absolute inset-x-0 text-sm/snug text-muted-foreground transition-colors',
              active === number && 'text-foreground',
            )}
          >
            <span className="mr-1.5 font-semibold text-primary">{number}</span>
            {/* The viewer's own rendered output, already cleaned by its schema */}
            <span dangerouslySetInnerHTML={{ __html: html }} />
          </li>
        ))}
      </ol>
      {shown && (
        <aside
          aria-label={`Note ${shown.number}`}
          className="d-note fixed inset-x-0 bottom-0 z-50 border-t-2 border-primary bg-popover p-5 pr-14 pb-8 shadow-sheet xl:hidden"
        >
          <span className="mr-2 font-semibold text-primary">{shown.number}</span>
          <span dangerouslySetInnerHTML={{ __html: shown.html }} />
          <button
            type="button"
            aria-label="Fermer la note"
            onClick={() => setActive(null)}
            className={cn('absolute top-2 right-2 grid size-11 place-items-center', FOCUS)}
          >
            <X className="size-5" />
          </button>
        </aside>
      )}
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const { viewer, text, images, openImage } = useViewer(artwork);
  const all = useAllNotices().sort(byArtist);
  const next = all[(all.findIndex(({ id }) => id === notice.id) + 1) % all.length];
  const { place } = artwork;

  const facts = [
    artwork.creationYear,
    artwork.medium,
    notice.sizeKnown && artwork.dimensions,
    place && [place.name, placeLocality(place)].filter(Boolean).join(', '),
  ].filter(Boolean);

  return (
    <article className="px-4 pt-8 pb-28 sm:px-12 lg:pt-14 xl:mx-auto xl:max-w-[62rem]">
      <button
        type="button"
        onClick={() => openImage()}
        aria-label="Agrandir l’image"
        className={cn('block cursor-zoom-in', FOCUS)}
      >
        <Picture notice={notice} eager className="max-h-[64svh] w-auto max-w-full" />
      </button>
      <header className="mt-8 mb-10 max-w-[36rem]">
        <h1 className="text-4xl/[1.08] text-balance italic sm:text-5xl/[1.05]">{artwork.title}</h1>
        <p className="mt-3 text-xl">{notice.artist}</p>
        <p className="mt-2 text-muted-foreground">{facts.join('. ')}.</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {saveButton}
          <ShareButton title={artwork.title} text={artwork.title} />
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => openImage(1)}
              className="px-2 text-primary underline underline-offset-4"
            >
              {images.length} planches
            </button>
          )}
          {place && (
            <Link
              to="/carte"
              search={{ place: place.id }}
              className="px-2 text-primary underline underline-offset-4"
            >
              Situer
            </Link>
          )}
        </div>
      </header>
      <MarginNotes>{text()}</MarginNotes>
      <div className="max-w-[36rem]">
        {artwork.sources && (
          <section className="mt-14">
            <h2 className="text-2xl">Bibliographie</h2>
            <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
          </section>
        )}
        <p className="mt-14 border-t pt-6 text-lg">
          Notice suivante :{' '}
          <NoticeLink
            notice={next}
            className={cn('text-primary italic underline underline-offset-4', FOCUS)}
          >
            {next.title}
          </NoticeLink>
          , {next.artist}
        </p>
      </div>
      {viewer}
    </article>
  );
}
