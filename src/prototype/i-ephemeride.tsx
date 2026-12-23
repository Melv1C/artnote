/** PROTOTYPE, throwaway. I. Éphéméride: one painting a day, on a tear-off calendar. */
import { Link } from '@tanstack/react-router';
import { CalendarDays, Search, Sun } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { cn } from '@/lib/utils';

import { FOCUS, MoreMenu, useDrag, useIsClient } from './mobile';
import { describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

const DAY = 86_400_000;
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-BE', options);
const weekday = format({ weekday: 'long' });
const month = format({ month: 'long' });
const monthYear = format({ month: 'long', year: 'numeric' });

const daysAgo = (days: number) => {
  const today = new Date();

  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - days, 12);
};

/** The day's work: the notices take turns, so each day keeps its own. */
const ofDay = (date: Date, notices: Notice[]) =>
  notices[Math.floor(date.getTime() / DAY) % notices.length];

export function Shell({ children }: { children: ReactNode }) {
  const tab =
    'flex h-14 flex-1 items-center justify-center gap-2 text-muted-foreground data-[status=active]:font-semibold data-[status=active]:text-foreground';

  return (
    <div className="flex min-h-dvh flex-col">
      <main id="contenu" className="flex flex-1 flex-col pt-safe">
        {children}
      </main>
      <nav
        aria-label="Navigation principale"
        className="sticky bottom-0 z-40 flex items-center border-t border-foreground/10 bg-background px-2 pb-safe"
      >
        <Link to="/" activeOptions={{ exact: true }} className={cn(tab, FOCUS)}>
          <Sun className="size-5" /> Aujourd’hui
        </Link>
        <Link to="/artworks" className={cn(tab, FOCUS)}>
          <CalendarDays className="size-5" /> Le mois
        </Link>
        <MoreMenu />
      </nav>
    </div>
  );
}

function DateHead({ date }: { date: Date }) {
  const sunday = date.getDay() === 0;

  return (
    <div className="flex items-end justify-between gap-3">
      <p
        className={cn(
          'text-[7.5rem]/[0.78] font-bold tracking-[-0.05em] lining-nums',
          sunday && 'text-primary',
        )}
      >
        {date.getDate()}
      </p>
      <p className="pb-0.5 text-right text-xl/tight">
        <span className={cn('block font-semibold', sunday && 'text-primary')}>
          {weekday.format(date)}
        </span>
        {month.format(date)}
      </p>
    </div>
  );
}

function Leaf({ date, notice, children }: { date: Date; notice: Notice; children?: ReactNode }) {
  return (
    <div className="i-leaf flex h-full flex-col bg-card px-5 pt-8 pb-5">
      <DateHead date={date} />
      <Picture
        notice={notice}
        eager
        className="mt-5 min-h-0 w-full flex-1 object-contain"
        alt={notice.title}
      />
      <p className="mt-4 text-2xl/tight font-semibold text-balance">{notice.title}</p>
      <p className="mt-1 text-muted-foreground">{notice.artist}</p>
      {children}
    </div>
  );
}

export function Home() {
  const notices = useAllNotices();
  const client = useIsClient();
  const [torn, setTorn] = useState(false);
  const [refused, setRefused] = useState(false);

  const drag = useDrag('y', distance => {
    if (Math.abs(distance) > 70) setTorn(true);
  });

  const holdToday = useDrag('y', distance => {
    if (Math.abs(distance) > 70) setRefused(true);
  });

  if (!client) return null;

  const today = daysAgo(0);
  const yesterday = daysAgo(1);
  const todays = ofDay(today, notices);

  return (
    <div className="flex flex-1 flex-col px-5 pt-4 pb-6">
      <h1 className="text-center text-xl font-semibold">ArtNote</h1>
      <div className="i-block relative mt-4 min-h-[33rem] flex-1">
        <div
          {...holdToday}
          className="i-hold absolute inset-0"
          style={holdToday.style}
          inert={!torn}
        >
          <Leaf date={today} notice={todays}>
            <NoticeLink
              notice={todays}
              onPointerDown={event => event.stopPropagation()}
              className={cn(
                'mt-4 flex h-13 items-center justify-center bg-primary text-lg font-semibold text-primary-foreground',
                FOCUS,
              )}
            >
              Lire son histoire
            </NoticeLink>
          </Leaf>
        </div>
        <div
          {...drag}
          className={cn('i-tear absolute inset-0 cursor-grab', torn && 'i-torn')}
          style={drag.style}
          inert={torn}
        >
          <Leaf date={yesterday} notice={ofDay(yesterday, notices)}>
            <button
              type="button"
              onPointerDown={event => event.stopPropagation()}
              onClick={() => setTorn(true)}
              className={cn('mt-4 h-13 border-2 border-foreground text-lg font-semibold', FOCUS)}
            >
              Arracher la feuille d’hier
            </button>
          </Leaf>
        </div>
        <span aria-hidden="true" className="i-binding absolute inset-x-0 -top-1 z-10 h-6" />
      </div>
      <p role="status" className="mt-4 h-6 text-center">
        {refused && 'La feuille de demain se découvre demain.'}
      </p>
    </div>
  );
}

function Month({ first, notices }: { first: Date; notices: Notice[] }) {
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const now = daysAgo(0).getTime();

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-semibold first-letter:uppercase">{monthYear.format(first)}</h2>
      <ol className="mt-3 grid grid-cols-7 gap-1.5">
        {Array.from({ length: count }, (_, i) => {
          const date = new Date(first.getFullYear(), first.getMonth(), i + 1, 12);
          const notice = ofDay(date, notices);
          const past = date.getTime() <= now;
          const style: CSSProperties = i === 0 ? { gridColumnStart: offset + 1 } : {};

          return (
            <li key={i} style={style} className="relative aspect-3/4">
              {past ? (
                <NoticeLink
                  notice={notice}
                  aria-label={`${i + 1}, ${notice.title}`}
                  className={cn(
                    'block size-full overflow-hidden',
                    date.getTime() === now && 'ring-3 ring-primary ring-offset-2 ring-offset-background',
                    FOCUS,
                  )}
                >
                  <Picture notice={notice} className="size-full object-cover" />
                  <span className="absolute bottom-0 left-0 bg-card px-1 text-sm font-bold lining-nums">
                    {i + 1}
                  </span>
                </NoticeLink>
              ) : (
                <span className="grid size-full place-items-center border border-foreground/15 font-semibold text-muted-foreground lining-nums">
                  {i + 1}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const all = useAllNotices();
  const client = useIsClient();
  const today = daysAgo(0);

  return (
    <div className="px-5 pt-5 pb-10">
      <h1 className="sr-only">Le mois</h1>
      <label className="relative block">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn('h-12 w-full bg-card pr-4 pl-12', FOCUS)}
        />
      </label>
      {value && notices.length === 0 && <Empty />}
      {value ? (
        <ul className="mt-6 space-y-3">
          {notices.map(notice => (
            <li key={notice.id}>
              <NoticeLink notice={notice} className={cn('flex items-center gap-4 bg-card p-3', FOCUS)}>
                <Picture notice={notice} className="h-24 w-18 object-cover" />
                <span>
                  <span className="block text-lg/tight font-semibold">{notice.title}</span>
                  <span className="text-muted-foreground">{notice.artist}</span>
                </span>
              </NoticeLink>
            </li>
          ))}
        </ul>
      ) : (
        client &&
        [0, 1].map(back => (
          <Month
            key={back}
            first={new Date(today.getFullYear(), today.getMonth() - back, 1, 12)}
            notices={all}
          />
        ))
      )}
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const all = useAllNotices();
  const client = useIsClient();
  const { viewer, text, openImage } = useViewer(artwork);
  const ago = Array.from({ length: all.length }, (_, i) => i).find(
    days => ofDay(daysAgo(days), all).id === notice.id,
  );
  const before = ago === undefined ? undefined : ofDay(daysAgo(ago + 1), all);

  return (
    <article className="px-3 pt-4 pb-10">
      <div className="i-block relative">
        <div className="i-leaf bg-card px-5 pt-10 pb-8">
          {client && ago !== undefined && <DateHead date={daysAgo(ago)} />}
          <button
            type="button"
            onClick={() => openImage()}
            aria-label="Agrandir l’image"
            className={cn('mt-6 -mx-5 block w-[calc(100%+2.5rem)] bg-secondary', FOCUS)}
          >
            <Picture notice={notice} eager className="mx-auto max-h-[60svh] w-auto max-w-full" />
          </button>
          <h1 className="mt-6 text-4xl/[1.08] font-semibold tracking-tight text-balance">
            {artwork.title}
          </h1>
          <p className="mt-2 text-lg">{notice.artist}</p>
          <p className="mt-1 text-muted-foreground">
            {[artwork.creationYear, artwork.medium, artwork.place?.name].filter(Boolean).join(', ')}
          </p>
          <div className="mt-8">{text()}</div>
          {artwork.sources && (
            <details className="mt-8 border-t pt-4">
              <summary className="text-lg font-semibold">Bibliographie</summary>
              <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
            </details>
          )}
          <div className="mt-8 flex flex-wrap gap-2">
            {saveButton}
            <ShareButton title={artwork.title} text={artwork.title} />
          </div>
        </div>
        <span aria-hidden="true" className="i-binding absolute inset-x-0 -top-1 h-6" />
      </div>
      {before && client && (
        <NoticeLink notice={before} className={cn('mt-8 flex items-center gap-4 px-2', FOCUS)}>
          <Picture notice={before} className="h-28 w-21 object-cover" />
          <span>
            <span className="block text-muted-foreground">La veille</span>
            <span className="block text-xl/tight font-semibold">{before.title}</span>
          </span>
        </NoticeLink>
      )}
      {viewer}
    </article>
  );
}
