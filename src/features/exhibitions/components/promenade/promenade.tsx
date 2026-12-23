import { Link } from '@tanstack/react-router';
import { ArrowDown, Plus } from 'lucide-react';
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { artistNames } from '@/features/artworks/lib/artwork-display';
import { BIBLIOGRAPHY, CONCLUSION } from '@/features/exhibitions/lib/promenade/sections';
import { planWalk } from '@/features/exhibitions/lib/promenade/walk';
import { cn } from '@/lib/utils';
import type { Exhibition } from '@/schemas/exhibition/exhibition';
import type { ExhibitionItem } from '@/schemas/exhibition/item';

import { openRoom, type Position } from './open-room';
import { PromenadeSheet } from './promenade-sheet';

const ENTRANCE = 60;

declare module 'react' {
  interface CSSProperties {
    '--walk'?: string;
  }
}

function PaintingLabel({
  item,
  shown,
  onOpen,
}: {
  item: ExhibitionItem;
  shown: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      inert={!shown}
      onClick={onOpen}
      className={cn(
        'absolute inset-x-4 bottom-5 mx-auto flex max-w-md cursor-pointer items-center gap-4 rounded-2xl bg-background p-4 text-left text-foreground shadow-xl transition duration-500 outline-none focus-visible:ring-3 focus-visible:ring-ring',
        !shown && 'translate-y-10 opacity-0',
      )}
    >
      <span className="min-w-0 flex-1">
        {item.artists.length > 0 && (
          <span className="block text-sm font-semibold">{artistNames(item.artists)}</span>
        )}
        <span className="work-title block text-2xl/tight">{item.title}</span>
        {item.place && (
          <span className="block text-sm text-muted-foreground">{item.place.name}</span>
        )}
      </span>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <Plus className="size-5" aria-hidden="true" />
        <span className="sr-only">Lire le texte</span>
      </span>
    </button>
  );
}

/**
 * An exhibition as one big room to walk through by scrolling. It starts in front of `place`, the
 * id of a stop, and keeps it up to date. `onOpenChange`: the room is there to see, or gone;
 * `onLost`: the browser took the canvas back, mount another.
 */
export function Promenade({
  exhibition,
  place,
  onOpenChange,
  onLost,
  onUnsupported,
}: {
  exhibition: Exhibition;
  place: RefObject<string | undefined>;
  onOpenChange: (isOpen: boolean) => void;
  onLost: () => void;
  onUnsupported: () => void;
}) {
  const { stops, length } = useMemo(() => planWalk(exhibition), [exhibition]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const [stopId, setStopId] = useState<string>();
  const [begun, setBegun] = useState(true);
  const [unfinished, setUnfinished] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const [label, setLabel] = useState<ExhibitionItem>();

  useLayoutEffect(() => {
    const start = stops.find(({ id }) => id === place.current);

    globalThis.scrollTo({ top: start?.scroll ?? 0, behavior: 'instant' });
  }, [stops, place]);

  useEffect(() => {
    if (!canvas.current) {
      return;
    }

    const onMove = (position: Position) => {
      const { stop, progress } = position;

      setStopId(stop?.id);

      setUnfinished(position.unfinished);

      setBegun(globalThis.scrollY > ENTRANCE);

      line.current?.style.setProperty('--walked', String(progress));

      if (stop) {
        place.current = stop.id;
      } else if (globalThis.scrollY <= ENTRANCE) {
        place.current = undefined;
      }

      if (stop?.kind === 'painting') {
        setLabel(exhibition.items.find(({ id }) => id === stop.id));
      }
    };

    const close = openRoom({
      canvas: canvas.current,
      exhibition,
      onMove,
      onOpen: () => onOpenChange(true),
      onLost,
      onFail: onUnsupported,
    });

    if (!close) {
      onUnsupported();

      return;
    }

    return () => {
      onOpenChange(false);

      close();
    };
  }, [exhibition, place, onOpenChange, onLost, onUnsupported]);

  const atPainting = label !== undefined && label.id === stopId;
  const atEnd = stopId === CONCLUSION;

  const open = () => {
    if (stopId && (atPainting || unfinished)) {
      setOpened(stopId);
    }
  };

  return (
    <div data-promenade="" className="h-walk bg-room" style={{ '--walk': `${length}px` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas
          ref={canvas}
          aria-hidden="true"
          onClick={open}
          className="absolute inset-0 size-full"
        />
        <span
          ref={line}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 origin-left scale-x-(--walked,0) bg-primary"
        />

        <p
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 font-medium text-room-foreground transition-opacity duration-500',
            begun && 'opacity-0',
          )}
        >
          Faites défiler pour entrer
          <ArrowDown className="size-5 motion-safe:animate-bounce" aria-hidden="true" />
        </p>

        {label && <PaintingLabel item={label} shown={atPainting} onOpen={open} />}

        <div className="absolute inset-x-0 bottom-6 flex flex-wrap justify-center gap-2 px-4 empty:hidden">
          {unfinished && (
            <Button type="button" size="lg" shape="pill" onClick={open}>
              Lire la suite
            </Button>
          )}
          {atEnd && exhibition.bibliography && (
            <Button type="button" size="lg" shape="pill" onClick={() => setOpened(BIBLIOGRAPHY)}>
              Bibliographie
            </Button>
          )}
          {atEnd && (
            <Button asChild size="lg" shape="pill">
              <Link to="/expositions">Autres expositions</Link>
            </Button>
          )}
        </div>
      </div>

      <PromenadeSheet exhibition={exhibition} opened={opened} onClose={() => setOpened(null)} />
    </div>
  );
}
