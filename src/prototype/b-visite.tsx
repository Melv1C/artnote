/** PROTOTYPE, throwaway. B. Visite: a companion in the museum. Museums first, then their works. */
import { useQuery } from '@tanstack/react-query';
import { Link, useSearch } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight, LocateFixed, Pause, Play, Search, X } from 'lucide-react';
import { lazy, useEffect, useState, type ReactNode } from 'react';

import { SITE_NAV } from '@/components/layout/site-navigation';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { fetchMapPlaces } from '@/features/places/actions/place-queries';
import { MapSlot } from '@/features/places/components/map-slot';
import { placeMapUrl } from '@/features/places/lib/place-display';
import { plural } from '@/lib/text/plural';
import { cn } from '@/lib/utils';

import { byPlace, describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  AccountControls,
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

const PlacesMap = lazy(async () => {
  const { PlacesMap: component } = await import('@/features/places/components/places-map');

  return { default: component };
});

const NAV = SITE_NAV.filter(item => item.tabBarOnly !== true);
const FOCUS = 'outline-none focus-visible:ring-4 focus-visible:ring-ring';
const minutes = (notices: Notice[]) => notices.reduce((sum, notice) => sum + notice.minutes, 0);

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col pb-tabbar md:pb-0">
      <header className="sticky top-0 z-40 bg-(--sign) pt-safe text-(--sign-foreground)">
        <div className="flex h-(--header-height) items-center justify-between gap-8 px-4 sm:px-6">
          <Link to="/" className={cn('text-2xl font-black tracking-tight', FOCUS)}>
            ArtNote
          </Link>
          <nav aria-label="Navigation principale" className="hidden flex-1 md:block">
            <ul className="flex">
              {NAV.map(item => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={cn(
                      'flex h-(--header-height) items-center px-4 text-lg font-bold hover:bg-black/10 data-[status=active]:bg-[#15171c] data-[status=active]:text-white',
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
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 bg-[#15171c] pb-safe text-white md:hidden"
      >
        <ul className="flex h-(--tabbar-height)">
          {SITE_NAV.map(item => (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                activeOptions={{ exact: item.exact }}
                className="flex h-full flex-col items-center justify-center gap-1 text-[0.7rem] font-bold data-[status=active]:bg-(--sign) data-[status=active]:text-(--sign-foreground)"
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

const RADIUS = 6371;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

function kilometres(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const a =
    Math.sin(rad(to.latitude - from.latitude) / 2) ** 2 +
    Math.cos(rad(from.latitude)) *
      Math.cos(rad(to.latitude)) *
      Math.sin(rad(to.longitude - from.longitude) / 2) ** 2;

  return 2 * RADIUS * Math.asin(Math.sqrt(a));
}

const distance = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 1 });

export function Home() {
  const [here, setHere] = useState<GeolocationCoordinates | null>(null);
  const [failed, setFailed] = useState(false);
  const { data: places } = useQuery({
    queryKey: ['prototype-map'],
    queryFn: async () => fetchMapPlaces(),
  });

  const museums = byPlace(useAllNotices())
    .map(museum => ({ ...museum, km: here && kilometres(here, museum.place) }))
    .sort((a, b) => (a.km ?? 0) - (b.km ?? 0));

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
      <div>
        <div className="bg-(--sign) px-4 pt-6 pb-8 text-(--sign-foreground) sm:px-6 lg:pt-12 lg:pb-12">
          <h1 className="max-w-[12ch] text-5xl/[0.95] font-black tracking-tight sm:text-7xl/[0.92]">
            Quel musée visitez-vous ?
          </h1>
          <p className="mt-4 max-w-lg text-lg/snug font-medium">
            Choisissez un lieu : ArtNote vous raconte ses tableaux pendant que vous êtes devant.
          </p>
          <button
            type="button"
            onClick={() =>
              navigator.geolocation.getCurrentPosition(
                ({ coords }) => setHere(coords),
                () => setFailed(true),
              )
            }
            className={cn(
              'mt-6 inline-flex h-13 items-center gap-3 rounded-lg bg-[#15171c] px-5 text-lg font-bold text-white hover:bg-black',
              FOCUS,
            )}
          >
            <LocateFixed className="size-5" />
            Trouver le plus proche
          </button>
          {failed && (
            <p className="mt-3 font-medium">
              Votre position n’est pas disponible. Choisissez un musée dans la liste.
            </p>
          )}
        </div>
        <ul>
          {museums.map(({ place, notices, km }) => (
            <li key={place.id} className="border-b-4 border-foreground">
              <Link
                to="/artworks"
                search={{ place: place.name }}
                className={cn(
                  'group flex items-center gap-4 px-4 py-5 hover:bg-(--sign) hover:text-(--sign-foreground) sm:gap-6 sm:px-6',
                  FOCUS,
                )}
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-[#15171c] text-white sm:size-16">
                  <ArrowRight className="size-8 stroke-3 transition-transform group-hover:translate-x-1" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xl/tight font-extrabold text-balance sm:text-3xl/tight">
                    {place.name}
                  </span>
                  <span className="mt-1 block text-base font-medium sm:text-lg">
                    {place.city}
                    {km !== null && `, à ${distance.format(km)} km`}
                    <span className="ml-3 opacity-75">
                      {plural(notices.length, 'tableau', 'tableaux')}, {minutes(notices)} min
                    </span>
                  </span>
                </span>
                <span className="hidden shrink-0 gap-2 sm:flex">
                  {notices.slice(0, 3).map(notice => (
                    <Picture
                      key={notice.id}
                      notice={notice}
                      eager
                      className="size-16 rounded-md object-cover"
                    />
                  ))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="px-4 pt-6 pb-24 text-lg font-medium sm:px-6">
          Pas en visite ?{' '}
          <Link to="/artworks" className="underline underline-offset-4">
            Lisez toutes les notices
          </Link>
        </p>
      </div>
      <div className="sticky top-(--header-total) hidden h-map-desktop lg:block">
        <MapSlot unavailable="La carte ne peut pas s’afficher ici." className="h-full">
          {places && <PlacesMap places={places} />}
        </MapSlot>
      </div>
    </div>
  );
}

function Stop({ notice, step }: { notice: Notice; step: number }) {
  return (
    <NoticeLink
      notice={notice}
      className={cn('group grid gap-4 py-6 sm:grid-cols-[16rem_minmax(0,1fr)] sm:gap-8', FOCUS)}
    >
      <Picture
        notice={notice}
        className="aspect-4/3 w-full rounded-lg object-cover object-[50%_30%]"
      />
      <span className="self-center">
        <span className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--sign) text-lg font-black text-(--sign-foreground)">
            {step}
          </span>
          <span className="text-2xl/tight font-extrabold group-hover:underline sm:text-3xl/tight">
            {notice.title}
          </span>
        </span>
        <span className="mt-1 block text-lg font-semibold sm:pl-12">
          {notice.artist}, {notice.artwork.creationYear}
        </span>
        <span className="mt-2 line-clamp-2 max-w-prose text-muted-foreground sm:ml-12">
          {notice.lead}
        </span>
        <span className="mt-2 block font-bold sm:pl-12">{notice.minutes} min</span>
      </span>
    </NoticeLink>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const selected = useSearch({ strict: false }).place?.toString();
  const museums = byPlace(notices);
  const all = byPlace(useAllNotices());

  const chip =
    'inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border-2 border-foreground px-4 font-bold aria-[current]:bg-foreground aria-[current]:text-background hover:bg-(--sign) hover:text-(--sign-foreground)';

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-6">
      <label className="relative block">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-4 left-4 size-6" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn(
            'h-14 w-full rounded-lg border-2 border-foreground bg-card pr-4 pl-13 text-lg font-medium',
            FOCUS,
          )}
        />
      </label>
      <nav aria-label="Lieux" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
        <Link to="/artworks" search={{}} aria-current={selected ? undefined : 'true'} className={chip}>
          Tous les lieux
        </Link>
        {all.map(({ place }) => (
          <Link
            key={place.id}
            to="/artworks"
            search={{ place: place.name }}
            aria-current={selected === place.name ? 'true' : undefined}
            className={chip}
          >
            {place.city}
            {selected === place.name && <X className="hidden size-4" />}
          </Link>
        ))}
      </nav>
      <h1 className="sr-only">{selected ?? 'Notices'}</h1>
      {notices.length === 0 && <Empty />}
      {museums.map(({ place, notices: works }) => (
        <section key={place.id} aria-label={place.name} className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-lg bg-[#15171c] px-5 py-4 text-white">
            <div>
              <h2 className="text-2xl/tight font-extrabold sm:text-3xl/tight">{place.name}</h2>
              <p className="font-medium text-white/80">
                {place.address ?? place.city}. {plural(works.length, 'tableau', 'tableaux')},{' '}
                {minutes(works)} min de lecture
              </p>
            </div>
            <a
              href={placeMapUrl(place)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-lg bg-(--sign) px-4 font-bold text-(--sign-foreground)',
                FOCUS,
              )}
            >
              Y aller
              <ArrowUpRight className="size-5 stroke-3" />
            </a>
          </div>
          <ol className="divide-y-2 divide-border">
            {works.map((notice, index) => (
              <li key={notice.id}>
                <Stop notice={notice} step={index + 1} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Reads the notice aloud with the device's French voice, so the eyes stay on the painting. */
function useListen(text: string) {
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle');

  useEffect(() => () => globalThis.speechSynthesis?.cancel(), []);

  const toggle = () => {
    const speech = globalThis.speechSynthesis;

    if (state === 'playing') {
      speech.pause();
      setState('paused');

      return;
    }

    if (state === 'paused') {
      speech.resume();
      setState('playing');

      return;
    }

    const sentences = text.match(/[^.!?]+[.!?]*/g) ?? [text];

    for (const [index, sentence] of sentences.entries()) {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = 'fr-BE';
      if (index === sentences.length - 1) utterance.addEventListener('end', () => setState('idle'));
      speech.speak(utterance);
    }

    setState('playing');
  };

  return { state, toggle };
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const { viewer, text, openImage } = useViewer(artwork);
  const { state, toggle } = useListen(notice.text);
  const { place } = artwork;
  const here = byPlace(useAllNotices()).find(museum => museum.place.id === place?.id)?.notices ?? [];
  const at = here.findIndex(({ id }) => id === notice.id);
  const next = here.length > 1 ? here[(at + 1) % here.length] : undefined;
  const Icon = state === 'playing' ? Pause : Play;
  const label = { idle: 'Écouter', playing: 'Pause', paused: 'Reprendre' }[state];

  return (
    <article className="lg:grid lg:grid-cols-2">
      <button
        type="button"
        onClick={() => openImage()}
        aria-label="Agrandir l’image"
        className={cn(
          'block w-full cursor-zoom-in bg-wall lg:sticky lg:top-(--header-total) lg:h-map-desktop',
          FOCUS,
        )}
      >
        <Picture
          notice={notice}
          eager
          className="mx-auto max-h-[62svh] w-auto object-contain lg:size-full lg:max-h-none lg:p-8"
        />
      </button>

      <div className="px-4 pb-32 sm:px-8 lg:px-12">
        {place && (
          <Link
            to="/artworks"
            search={{ place: place.name }}
            className={cn(
              '-mx-4 flex items-center gap-3 bg-(--sign) px-4 py-3 font-bold text-(--sign-foreground) sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12',
              FOCUS,
            )}
          >
            <span className="min-w-0 flex-1 truncate">{place.name}</span>
            <span className="shrink-0">
              Tableau {at + 1} sur {here.length}
            </span>
          </Link>
        )}
        <h1 className="mt-8 text-4xl/[1] font-black tracking-tight text-balance sm:text-6xl/[0.95]">
          {artwork.title}
        </h1>
        <p className="mt-3 text-2xl/tight font-bold">
          {notice.artist}, {artwork.creationYear?.toLowerCase()}
        </p>
        <p className="mt-1 text-lg text-muted-foreground">
          {[artwork.medium, notice.sizeKnown && artwork.dimensions].filter(Boolean).join(', ')}
        </p>

        <div className="mt-6 hidden flex-wrap items-center gap-2 md:flex">
          <ListenButton Icon={Icon} label={`${label} (${notice.minutes} min)`} onClick={toggle} />
          {saveButton}
          <ShareButton title={artwork.title} text={artwork.title} />
        </div>

        <div className="mt-8 max-w-prose">{text()}</div>
        <div className="mt-8 flex flex-wrap gap-2 md:hidden">
          {saveButton}
          <ShareButton title={artwork.title} text={artwork.title} />
        </div>
        {artwork.sources && (
          <details className="mt-10 max-w-prose border-y-2 py-4">
            <summary className="cursor-pointer text-lg font-bold">Bibliographie</summary>
            <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
          </details>
        )}
        {next && (
          <section className="mt-10">
            <h2 className="text-2xl font-extrabold">Ensuite, dans ce musée</h2>
            <Stop notice={next} step={here.indexOf(next) + 1} />
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 border-t-2 border-foreground bg-background p-2 md:hidden">
        <ListenButton Icon={Icon} label={label} onClick={toggle} />
        {next && (
          <NoticeLink
            notice={next}
            className="flex h-12 min-w-0 flex-1 items-center justify-end gap-2 px-2 font-bold"
          >
            <span className="truncate">{next.title}</span>
            <ArrowRight className="size-5 shrink-0 stroke-3" />
          </NoticeLink>
        )}
      </div>
      {viewer}
    </article>
  );
}

function ListenButton({
  Icon,
  label,
  onClick,
}: {
  Icon: typeof Play;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-12 shrink-0 items-center gap-2 rounded-lg bg-(--sign) px-5 text-lg font-bold text-(--sign-foreground) hover:brightness-95',
        FOCUS,
      )}
    >
      <Icon className="size-5 fill-current" />
      {label}
    </button>
  );
}
