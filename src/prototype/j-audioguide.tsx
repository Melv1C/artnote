/** PROTOTYPE, throwaway. J. Audioguide: the notice is told aloud and the painting follows. */
import { Link, useParams } from '@tanstack/react-router';
import { Headphones, ListMusic, Pause, Play, RotateCcw, RotateCw, Search } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { cn } from '@/lib/utils';

import { detailsOf } from './details';
import { Focus, FOCUS, MoreMenu, useSize } from './mobile';
import { byPlace, describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

const sentencesOf = ({ text }: Notice) =>
  text.match(/.+?[.!?](?=\s+[A-ZÀ-Ý«]|$)|.+$/g)?.map(sentence => sentence.trim()) ?? [text];

/** Seconds a voice takes, at an audio guide's unhurried pace. */
const secondsOf = (sentence: string) => sentence.split(' ').length / 2.4 + 0.5;
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const total = (notice: Notice) => sentencesOf(notice).reduce((sum, s) => sum + secondsOf(s), 0);

interface Guide {
  notice: Notice | null;
  index: number;
  playing: boolean;
  start: (notice: Notice, index?: number) => void;
  toggle: () => void;
  seek: (index: number) => void;
}

const GuideContext = createContext<Guide | null>(null);

function useGuide() {
  const guide = use(GuideContext);
  if (!guide) throw new Error('useGuide needs the audio guide’s shell');

  return guide;
}

/** Speaks with the device's French voice; without one, the text still moves on at that pace. */
function useNarration(): Guide {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || !notice) return;
    const sentences = sentencesOf(notice);
    const sentence = sentences[index];
    let done = false;

    const next = () => {
      if (done) return;
      done = true;
      if (index + 1 < sentences.length) setIndex(index + 1);
      else setPlaying(false);
    };

    const speech = globalThis.speechSynthesis;
    const voice = speech?.getVoices().find(({ lang }) => lang.startsWith('fr'));
    const timer = setTimeout(next, secondsOf(sentence) * (voice ? 2500 : 1000));

    if (voice) {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.95;
      utterance.addEventListener('end', next);
      speech.speak(utterance);
    }

    return () => {
      done = true;
      clearTimeout(timer);
      speech?.cancel();
    };
  }, [playing, notice, index]);

  return {
    notice,
    index,
    playing,
    start: (chosen, from = 0) => {
      setNotice(chosen);
      setIndex(from);
      setPlaying(true);
    },
    toggle: () => setPlaying(!playing),
    seek: setIndex,
  };
}

export function Shell({ children }: { children: ReactNode }) {
  const guide = useNarration();
  const { notice, playing, toggle, index } = guide;
  const onPage = useParams({ strict: false }).artworkId;
  const mini = notice && notice.id !== onPage;

  const tab =
    'flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground data-[status=active]:text-primary';

  return (
    <GuideContext value={guide}>
      <div className={cn('min-h-dvh', onPage ? '' : mini ? 'pb-36' : 'pb-20')}>
        <main id="contenu" className="pt-safe">
          {children}
        </main>
        {!onPage && (
          <div className="fixed inset-x-0 bottom-0 z-40 bg-background pb-safe shadow-sheet">
            {mini && (
              <div className="flex items-center gap-3 px-4 pt-3">
                <NoticeLink
                  notice={notice}
                  className={cn('flex min-w-0 flex-1 items-center gap-3', FOCUS)}
                >
                  <Picture notice={notice} className="size-12 rounded-lg object-cover" />
                  <span className="min-w-0">
                    <span className="work-title block truncate text-lg/tight">{notice.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {sentencesOf(notice)[index]}
                    </span>
                  </span>
                </NoticeLink>
                <PlayButton playing={playing} onClick={toggle} />
              </div>
            )}
            <nav aria-label="Navigation principale" className="flex items-center px-2">
              <Link to="/" activeOptions={{ exact: true }} className={cn(tab, FOCUS)}>
                <Headphones className="size-5.5" /> Écouter
              </Link>
              <Link to="/artworks" className={cn(tab, FOCUS)}>
                <ListMusic className="size-5.5" /> Tout le programme
              </Link>
              <MoreMenu className="mx-4 text-muted-foreground" />
            </nav>
          </div>
        )}
      </div>
    </GuideContext>
  );
}

function PlayButton({
  playing,
  onClick,
  big,
}: {
  playing: boolean;
  onClick: () => void;
  big?: boolean;
}) {
  const Icon = playing ? Pause : Play;

  return (
    <button
      type="button"
      aria-label={playing ? 'Pause' : 'Écouter'}
      onClick={onClick}
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-94',
        big ? 'size-18' : 'size-12',
        FOCUS,
      )}
    >
      <Icon className={cn('fill-current', big ? 'size-8' : 'size-5', !playing && 'ml-0.5')} />
    </button>
  );
}

export function Home() {
  const notices = useAllNotices();
  const guide = useGuide();
  const [latest] = notices;
  const isLatest = guide.notice?.id === latest.id;

  return (
    <div className="pt-6">
      <h1 className="px-5 font-serif text-[2.5rem]/[1.05] font-medium tracking-tight">
        Regardez, on vous raconte
      </h1>
      <section
        aria-label="Dernière notice"
        className="relative mx-4 mt-6 overflow-hidden rounded-3xl bg-wall"
      >
        <NoticeLink notice={latest} className={cn('block p-5 pb-0', FOCUS)}>
          <Picture notice={latest} eager className="w-full rounded-lg shadow-painting" />
        </NoticeLink>
        <div className="flex items-center gap-4 p-5">
          <NoticeLink notice={latest} className={cn('min-w-0 flex-1', FOCUS)}>
            <span className="work-title block text-2xl/tight">{latest.title}</span>
            <span className="text-sm text-muted-foreground">
              {latest.artist}, {clock(total(latest))}
            </span>
          </NoticeLink>
          <PlayButton
            playing={isLatest && guide.playing}
            onClick={() => (isLatest ? guide.toggle() : guide.start(latest))}
          />
        </div>
      </section>
      {byPlace(notices).map(({ place, notices: works }) => (
        <section key={place.id} aria-label={place.name} className="mt-9">
          <div className="px-5">
            <h2 className="font-serif text-2xl/tight font-medium text-balance">{place.name}</h2>
            <p className="text-sm text-muted-foreground">
              {place.city}, {Math.round(works.reduce((sum, work) => sum + total(work), 0) / 60)} min
              d’écoute
            </p>
          </div>
          <ul className="no-scrollbar mt-3 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5">
            {works.map(notice => (
              <li key={notice.id} className="w-40 shrink-0 snap-start">
                <NoticeLink notice={notice} className={cn('block', FOCUS)}>
                  <Picture
                    notice={notice}
                    className="aspect-square w-full rounded-2xl object-cover object-[50%_25%]"
                  />
                  <span className="work-title mt-2 block text-lg/tight">{notice.title}</span>
                  <span className="text-sm text-muted-foreground">{clock(total(notice))}</span>
                </NoticeLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();
  const guide = useGuide();

  return (
    <div className="px-5 pt-6">
      <h1 className="font-serif text-4xl font-medium tracking-tight">Tout le programme</h1>
      <label className="relative mt-4 block">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn('h-12 w-full rounded-2xl bg-card pr-4 pl-12', FOCUS)}
        />
      </label>
      {notices.length === 0 && <Empty />}
      <ul className="mt-4">
        {notices.map(notice => {
          const isCurrent = guide.notice?.id === notice.id;

          return (
            <li key={notice.id} className="flex items-center gap-3 py-2.5">
              <NoticeLink
                notice={notice}
                className={cn('flex min-w-0 flex-1 items-center gap-4', FOCUS)}
              >
                <Picture notice={notice} className="size-16 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0">
                  <span className="work-title block text-lg/tight">{notice.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {notice.artist}, {clock(total(notice))}
                  </span>
                </span>
              </NoticeLink>
              <button
                type="button"
                aria-label={isCurrent && guide.playing ? 'Pause' : `Écouter ${notice.title}`}
                onClick={() => (isCurrent ? guide.toggle() : guide.start(notice))}
                className={cn(
                  'grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground',
                  FOCUS,
                )}
              >
                {isCurrent && guide.playing ? (
                  <Pause className="size-4.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 size-4.5 fill-current" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  // oxlint-disable-next-line -- the notice only changes with its id
  const notice = useMemo(() => describe(artwork), [artwork.id]);
  const guide = useGuide();
  const { viewer, text, openImage } = useViewer(artwork);
  const [mode, setMode] = useState<'listen' | 'read'>('listen');
  const cover = useRef<HTMLButtonElement>(null);
  const lines = useRef<HTMLOListElement>(null);
  const size = useSize(cover);
  const sentences = useMemo(() => sentencesOf(notice), [notice]);
  const isCurrent = guide.notice?.id === notice.id;
  const index = isCurrent ? guide.index : 0;
  const playing = isCurrent && guide.playing;
  const detail = isCurrent
    ? detailsOf(notice.id).find(({ at }) => sentences[index].includes(at))
    : undefined;
  const before = sentences.slice(0, index).reduce((sum, s) => sum + secondsOf(s), 0);
  const length = total(notice);
  const go = (to: number) => {
    const target = Math.min(sentences.length - 1, Math.max(0, to));
    if (isCurrent) guide.seek(target);
    else guide.start(notice, target);
  };

  useEffect(() => {
    const list = lines.current;
    const line = list?.children[index];
    if (!list || !(line instanceof HTMLElement)) return;
    list.scrollTo({ top: line.offsetTop - list.clientHeight * 0.22, behavior: 'smooth' });
  }, [index, mode]);

  const reading = mode === 'read';

  return (
    <article className={cn('flex flex-col', !reading && 'h-svh overflow-hidden')}>
      <header className="flex h-14 shrink-0 items-center justify-between px-3">
        <Link to="/" className={cn('px-2 font-serif text-xl font-medium', FOCUS)}>
          ArtNote
        </Link>
        <div role="group" aria-label="Mode" className="flex rounded-full bg-secondary p-1">
          {([['listen', 'Écouter'], ['read', 'Lire']] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                'h-9 rounded-full px-4 text-sm font-medium aria-pressed:bg-card aria-pressed:shadow-sm',
                FOCUS,
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <MoreMenu />
      </header>
      <button
        ref={cover}
        type="button"
        onClick={() => openImage()}
        aria-label="Agrandir l’image"
        className={cn('mx-4 block h-[36svh] w-[calc(100%-2rem)] shrink-0 overflow-hidden rounded-3xl bg-wall', FOCUS)}
      >
        <Focus notice={notice} detail={reading ? undefined : detail} {...size} />
      </button>
      <div className="shrink-0 px-5 pt-4">
        <h1 className="work-title text-2xl/tight">{artwork.title}</h1>
        <p className="text-sm text-muted-foreground">
          {[notice.artist, artwork.creationYear?.toLowerCase()].filter(Boolean).join(', ')}
        </p>
      </div>
      {reading ? (
        <div className="px-5 pt-6 pb-16">
          <div className="mb-6 flex flex-wrap gap-2">
            {saveButton}
            <ShareButton title={artwork.title} text={artwork.title} />
          </div>
          {text()}
          {artwork.sources && (
            <details className="mt-8 border-t pt-4">
              <summary className="text-lg font-medium">Bibliographie</summary>
              <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
            </details>
          )}
        </div>
      ) : (
        <>
          <ol
            ref={lines}
            className="no-scrollbar relative min-h-0 flex-1 space-y-4 overflow-y-auto mask-[linear-gradient(transparent,black_10%,black_75%,transparent)] px-5 pt-6 pb-40"
          >
            {sentences.map((sentence, at) => (
              <li key={at}>
                <button
                  type="button"
                  aria-current={at === index}
                  onClick={() => go(at)}
                  className={cn(
                    'block w-full text-left font-serif text-[1.4rem]/snug opacity-35 transition-opacity duration-500 aria-[current=true]:opacity-100',
                    FOCUS,
                  )}
                >
                  {sentence}
                </button>
              </li>
            ))}
          </ol>
          <div className="shrink-0 px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <input
              type="range"
              aria-label="Position"
              min={0}
              max={sentences.length - 1}
              value={index}
              onChange={event => go(Number(event.target.value))}
              className="block w-full accent-primary"
            />
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
              <span>{clock(before)}</span>
              <span>{clock(length)}</span>
            </div>
            <div className="flex items-center justify-center gap-8">
              <button
                type="button"
                aria-label="Phrase précédente"
                onClick={() => go(index - 1)}
                className={cn('grid size-12 place-items-center rounded-full', FOCUS)}
              >
                <RotateCcw className="size-6" />
              </button>
              <PlayButton
                big
                playing={playing}
                onClick={() => (isCurrent ? guide.toggle() : guide.start(notice))}
              />
              <button
                type="button"
                aria-label="Phrase suivante"
                onClick={() => go(index + 1)}
                className={cn('grid size-12 place-items-center rounded-full', FOCUS)}
              >
                <RotateCw className="size-6" />
              </button>
            </div>
          </div>
        </>
      )}
      {viewer}
    </article>
  );
}
