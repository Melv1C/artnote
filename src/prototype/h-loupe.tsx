/** PROTOTYPE, throwaway. H. Loupe: a detail first, then the whole painting, then its story. */
import { Link } from '@tanstack/react-router';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { ShareButton } from '@/features/artworks/components/share-button';
import { cn } from '@/lib/utils';

import { detailsOf, type Detail } from './details';
import { clamp, Crop, Focus, FOCUS, MoreMenu, useSize } from './mobile';
import { describe, useAllNotices, useNoticeSearch, type Notice } from './notices';
import {
  Empty,
  NoticeLink,
  Picture,
  useViewer,
  type ListPageProps,
  type NoticePageProps,
} from './shared';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="flex h-(--header-total) items-center justify-between pt-safe pr-2 pl-5">
        <Link to="/" className={cn('text-2xl font-semibold tracking-tight', FOCUS)}>
          ArtNote
        </Link>
        <div className="flex items-center">
          <Link
            to="/artworks"
            aria-label="Chercher une notice"
            className={cn('grid size-11 place-items-center rounded-full', FOCUS)}
          >
            <Search className="size-5.5" />
          </Link>
          <MoreMenu />
        </div>
      </header>
      <main id="contenu">{children}</main>
    </div>
  );
}

interface Seen {
  notice: Notice;
  detail: Detail;
}

function Lens({ seen, className }: { seen: Seen; className?: string }) {
  return (
    <span className={cn('h-lens relative block aspect-square overflow-hidden rounded-full', className)}>
      <Crop {...seen} />
    </span>
  );
}

/** From the lens to the whole painting: the circle opens while the image steps back. */
function Reveal({ seen, from, onClose }: { seen: Seen; from: DOMRect; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const { notice, detail } = seen;
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    close.current?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = '';
    };
  }, []);

  const view = { w: globalThis.innerWidth, h: globalThis.innerHeight };
  const width = Math.min(view.w - 32, view.h * 0.55 * notice.ratio);
  const height = width / notice.ratio;
  const left = (view.w - width) / 2;
  const top = Math.max(72, (view.h * 0.68 - height) / 2);
  const centre = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const zoom = from.width / detail.w / width;

  // Where the lens was cut, once kept inside the painting
  const x = clamp(detail.x, detail.w) * width;
  const y = clamp(detail.y, detail.w * notice.ratio) * height;
  const start = `translate(${centre.x - left - x * zoom}px, ${centre.y - top - y * zoom}px) scale(${zoom})`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={notice.title}
      className="fixed inset-0 z-50 bg-background transition-[clip-path] duration-900 ease-[cubic-bezier(.6,0,.2,1)]"
      style={{
        clipPath: open
          ? `circle(150vh at ${centre.x}px ${centre.y}px)`
          : `circle(${from.width / 2}px at ${centre.x}px ${centre.y}px)`,
      }}
      onKeyDown={event => event.key === 'Escape' && onClose()}
    >
      <img
        src={notice.image?.url}
        alt={notice.title}
        className="absolute max-w-none origin-top-left transition-transform duration-1100 ease-[cubic-bezier(.6,0,.2,1)]"
        style={{ width, height, left, top, transform: open ? 'none' : start }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full ring-2 ring-white transition-opacity delay-1000 duration-500"
        style={{
          width: detail.w * width,
          height: detail.w * width,
          left: left + x - (detail.w * width) / 2,
          top: top + y - (detail.w * width) / 2,
          opacity: open ? 1 : 0,
        }}
      />
      <button
        ref={close}
        type="button"
        aria-label="Fermer"
        onClick={onClose}
        className={cn('absolute top-[calc(env(safe-area-inset-top)+0.5rem)] right-3 grid size-11 place-items-center rounded-full', FOCUS)}
      >
        <X className="size-6" />
      </button>
      <div
        className="absolute inset-x-5 bottom-[calc(env(safe-area-inset-bottom)+1.75rem)] transition-opacity delay-500 duration-500"
        style={{ opacity: open ? 1 : 0 }}
      >
        <p className="text-2xl/tight font-semibold">{notice.title}</p>
        <p className="mt-1 text-muted-foreground">
          {[notice.artist, notice.artwork.creationYear?.toLowerCase()].filter(Boolean).join(', ')}
        </p>
        <NoticeLink
          notice={notice}
          className={cn(
            'mt-5 flex h-13 items-center justify-center rounded-full bg-primary text-lg font-medium text-primary-foreground',
            FOCUS,
          )}
        >
          Comprendre ce détail
        </NoticeLink>
      </div>
    </div>
  );
}

/** The lenses' sizes and places, repeated down the page. */
const LAYOUT = [
  'w-[86%] ml-[7%]',
  'w-[46%] ml-[2%]',
  'w-[42%] ml-auto -mt-[34%]',
  'w-[66%] ml-[-9%] mt-6',
  'w-[37%] ml-auto -mt-[30%]',
  'w-[74%] ml-auto -mr-[8%] mt-2',
  'w-[40%] ml-0 -mt-[26%]',
];

export function Home() {
  const notices = useAllNotices();
  const [opened, setOpened] = useState<(Seen & { from: DOMRect }) | null>(null);

  // One detail of each painting, then a second one: the same painting comes back much later.
  const seen = [0, 1].flatMap(rank =>
    notices.flatMap(notice => {
      const detail = detailsOf(notice.id)[rank];

      return detail ? [{ notice, detail }] : [];
    }),
  );
  // The boldest close-ups open the page
  const first = ['cmgj3vytc', 'cmkb8nzb7', 'cmfml6psa', 'cmiyg9w5o', 'cmfi4s6ii', 'cmkb5yh8t'];
  const rank = ({ notice }: Seen) => {
    const at = first.indexOf(notice.id.slice(0, 9));

    return at === -1 ? first.length : at;
  };
  const half = seen.length / 2;
  const ordered = [...seen.slice(0, half).sort((a, b) => rank(a) - rank(b)), ...seen.slice(half).sort((a, b) => rank(b) - rank(a))];

  return (
    <div className="overflow-x-clip px-5 pb-20">
      <h1 className="mt-3 max-w-[13ch] text-[2.6rem]/[1.02] font-semibold tracking-tight">
        Regardez de plus près
      </h1>
      <p className="mt-3 mb-8 max-w-[30ch] text-lg/snug text-muted-foreground">
        Touchez un détail pour découvrir le tableau d’où il vient.
      </p>
      <ul className="space-y-8">
        {ordered.map((each, index) => (
          <li key={`${each.notice.id}${each.detail.at}`} className={LAYOUT[index % LAYOUT.length]}>
            <button
              type="button"
              className={cn('group block w-full text-center', FOCUS)}
              onClick={event => {
                const lens = event.currentTarget.querySelector('.h-lens');
                if (lens) setOpened({ ...each, from: lens.getBoundingClientRect() });
              }}
            >
              <Lens seen={each} className="transition-transform group-active:scale-97" />
              <span className="mt-3 block text-base/tight font-medium text-balance">
                {each.detail.label}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {opened && <Reveal seen={opened} from={opened.from} onClose={() => setOpened(null)} />}
    </div>
  );
}

export function List({ notices }: ListPageProps) {
  const { value, setValue } = useNoticeSearch();

  return (
    <div className="px-5 pb-16">
      <h1 className="sr-only">Notices</h1>
      <label className="relative mt-2 block">
        <span className="sr-only">Rechercher une notice</span>
        <Search className="absolute top-4 left-5 size-5 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={event => setValue(event.target.value)}
          placeholder="Œuvre, artiste, musée…"
          className={cn('h-13 w-full rounded-full bg-secondary pr-5 pl-13 text-lg', FOCUS)}
        />
      </label>
      {notices.length === 0 && <Empty />}
      <ul className="mt-6 space-y-8">
        {notices.map(notice => (
          <li key={notice.id}>
            <NoticeLink notice={notice} className={cn('block', FOCUS)}>
              <span className="flex items-center">
                <Picture notice={notice} className="h-32 w-auto max-w-[45%] rounded-sm object-cover" />
                {detailsOf(notice.id)
                  .slice(0, 3)
                  .map(detail => (
                    <Lens
                      key={detail.at}
                      seen={{ notice, detail }}
                      className="-ml-4 w-22 shrink-0 ring-4 ring-background"
                    />
                  ))}
              </span>
              <span className="mt-3 block text-xl/tight font-semibold">{notice.title}</span>
              <span className="text-muted-foreground">{notice.artist}</span>
            </NoticeLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Finds a passage in rendered text, across its marks and links. */
function rangeOf(root: HTMLElement, passage: string) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: { node: Node; from: number }[] = [];
  let all = '';

  while (walker.nextNode()) {
    nodes.push({ node: walker.currentNode, from: all.length });
    all += walker.currentNode.textContent;
  }

  const at = all.indexOf(passage);
  if (at === -1) return null;
  const locate = (offset: number) => nodes.findLast(({ from }) => from <= offset)!;
  const range = document.createRange();
  const start = locate(at);
  const end = locate(at + passage.length - 1);
  range.setStart(start.node, at - start.from);
  range.setEnd(end.node, at + passage.length - end.from);

  return range;
}

export function NoticePage({ artwork, saveButton }: NoticePageProps) {
  const notice = describe(artwork);
  const all = useAllNotices();
  const next = all[(all.findIndex(({ id }) => id === notice.id) + 1) % all.length];
  const nextDetail = detailsOf(next.id)[0];
  const { viewer, text, openImage } = useViewer(artwork);
  const box = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const [active, setActive] = useState<Detail>();
  const [found, setFound] = useState<Detail[]>([]);

  useEffect(() => {
    const root = body.current;
    if (!root) return;
    let places: { detail: Detail; range: Range }[] = [];

    const collect = () => {
      places = detailsOf(notice.id)
        .flatMap(detail => {
          const range = rangeOf(root, detail.at);

          return range ? [{ detail, range }] : [];
        })
        .sort((a, b) => a.range.getBoundingClientRect().top - b.range.getBoundingClientRect().top);
      setFound(places.map(({ detail }) => detail));
      if (places.length > 0 && 'highlights' in CSS) {
        CSS.highlights.set('h-passage', new Highlight(...places.map(({ range }) => range)));
      }
    };

    /** The passage being read: the last one in the band just under the painting. */
    const follow = () => {
      const roof = box.current?.getBoundingClientRect().bottom ?? 0;
      const line = roof + (globalThis.innerHeight - roof) * 0.45;
      const read = places.filter(({ range }) => {
        const { top } = range.getBoundingClientRect();

        return top < line && top > roof - 60;
      });
      const detail = read.at(-1)?.detail;
      setActive(detail);
      if ('highlights' in CSS) {
        const range = read.at(-1)?.range;
        CSS.highlights.set('h-active', range ? new Highlight(range) : new Highlight());
      }
    };

    const observer = new ResizeObserver(() => {
      collect();
      follow();
    });
    observer.observe(root);
    globalThis.addEventListener('scroll', follow, { passive: true });

    return () => {
      observer.disconnect();
      globalThis.removeEventListener('scroll', follow);
      if ('highlights' in CSS) CSS.highlights.clear();
    };
  }, [notice.id]);

  const show = (detail: Detail) => {
    const range = body.current && rangeOf(body.current, detail.at);
    const roof = box.current?.offsetHeight ?? 0;
    if (!range) return;
    globalThis.scrollTo({
      top: range.getBoundingClientRect().top + globalThis.scrollY - roof - 90,
      behavior: 'smooth',
    });
  };

  return (
    <article>
      <div className="sticky top-0 z-30 bg-background">
        <button
          ref={box}
          type="button"
          onClick={() => openImage()}
          aria-label="Agrandir l’image"
          className={cn('block h-[44svh] w-full bg-secondary', FOCUS)}
        >
          <Focus notice={notice} detail={active} {...size} />
        </button>
        {found.length > 0 && (
          <ul
            aria-label="Détails racontés dans le texte"
            className="pointer-events-none absolute inset-x-0 -bottom-7 flex justify-center gap-2 *:pointer-events-auto"
          >
            {found.map(detail => (
              <li key={detail.at}>
                <button
                  type="button"
                  aria-label={detail.label}
                  aria-current={active === detail}
                  onClick={() => show(detail)}
                  className={cn(
                    'relative block size-14 overflow-hidden rounded-full border-3 border-background shadow-md transition-[scale] aria-[current=true]:scale-115 aria-[current=true]:border-primary',
                    FOCUS,
                  )}
                >
                  <Crop notice={notice} detail={detail} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="px-5 pt-14 pb-10">
        <h1 className="text-3xl/[1.08] font-semibold tracking-tight text-balance">{artwork.title}</h1>
        <p className="mt-2 text-lg">{notice.artist}</p>
        <p className="mt-1 text-muted-foreground">
          {[artwork.creationYear, artwork.medium, artwork.place?.name].filter(Boolean).join(', ')}
        </p>
        <div ref={body} className="mt-7">
          {text()}
        </div>
        {artwork.sources && (
          <details className="mt-8 border-t pt-4">
            <summary className="text-lg font-medium">Bibliographie</summary>
            <RichTextViewer content={artwork.sources} variant="notes" className="mt-3" />
          </details>
        )}
        <div className="mt-8 flex flex-wrap gap-2">
          {saveButton}
          <ShareButton title={artwork.title} text={artwork.title} />
        </div>
      </div>
      {nextDetail && (
        <NoticeLink
          notice={next}
          className={cn('relative z-40 block bg-secondary px-5 pt-10 pb-14 text-center', FOCUS)}
          style={{ '--ring': 'var(--primary)' } as CSSProperties}
        >
          <Lens seen={{ notice: next, detail: nextDetail }} className="mx-auto w-56" />
          <span className="mt-4 block text-xl font-semibold">{nextDetail.label}</span>
          <span className="text-muted-foreground">D’où vient ce détail ?</span>
        </NoticeLink>
      )}
      {viewer}
    </article>
  );
}
