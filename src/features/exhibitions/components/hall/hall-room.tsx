import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { FullPageMessage } from '@/components/full-page-message';
import { Button } from '@/components/ui/button';
import { PaintingLabel } from '@/features/exhibitions/components/painting-label';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import type { HallNotice } from '@/schemas/artwork/hall';

import { HallSheet } from './hall-sheet';
import { openHall } from './open-hall';

function Help({ shown }: { shown: boolean }) {
  return (
    <p
      className={cn(
        'absolute inset-x-4 bottom-8 mx-auto w-fit max-w-md rounded-2xl bg-background px-5 py-3 text-center text-sm text-foreground shadow-xl transition duration-500',
        !shown && 'invisible opacity-0',
      )}
    >
      <span className="pointer-coarse:hidden">
        Cliquez sur une œuvre ou sur le sol pour y aller, glissez pour regarder autour de vous. Les
        flèches ou ZQSD font marcher.
      </span>
      <span className="hidden pointer-coarse:inline">
        Touchez une œuvre ou le sol pour y aller, glissez pour regarder autour de vous.
      </span>
    </p>
  );
}

function Room({
  notices,
  onLost,
  onFail,
}: {
  notices: readonly HallNotice[];
  onLost: () => void;
  onFail: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [hasBegun, setHasBegun] = useState(false);
  const [sight, setSight] = useState<string | null>(null);
  const [label, setLabel] = useState<HallNotice>();
  const [isReading, setIsReading] = useState(false);
  const reading = useRef(false);
  const place = useDebounce(sight);

  const read = useCallback((isNoticeOpen: boolean) => {
    reading.current = isNoticeOpen;

    setIsReading(isNoticeOpen);
  }, []);

  useEffect(() => {
    if (!canvas.current) {
      return;
    }

    const close = openHall({
      canvas: canvas.current,
      notices,
      start: document.location.hash.slice(1),
      onOpen: () => setIsOpen(true),
      onWalk: () => setHasBegun(true),
      onSight: id => {
        setSight(id);

        if (id) {
          setHasBegun(true);

          setLabel(notices.find(notice => notice.id === id));
        }
      },
      isReading: () => reading.current,
      onRead: () => read(true),
      onLost,
      onFail,
    });

    if (!close) {
      onFail();

      return;
    }

    return close;
  }, [notices, read, onLost, onFail]);

  useEffect(() => {
    if (place && place !== document.location.hash.slice(1)) {
      void navigate({ to: '/salle', hash: place, replace: true, resetScroll: false });
    }
  }, [place, navigate]);

  return (
    <div data-promenade="" className="fixed inset-0 overflow-hidden bg-room select-none">
      <h1 className="sr-only">La salle</h1>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full touch-none" />
      <output
        className={cn(
          'absolute inset-0 grid place-items-center bg-room font-medium text-room-foreground transition-all duration-900',
          isOpen && 'pointer-events-none invisible opacity-0',
        )}
      >
        Ouverture de la salle…
      </output>
      <div className="pointer-events-none absolute inset-0 pt-safe pb-safe">
        <div className="pointer-events-auto m-3 w-fit rounded-full bg-background shadow-md">
          <Button asChild variant="outline" size="icon" shape="pill">
            <Link to="/artworks" aria-label="Toutes les notices">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <Help shown={isOpen && !hasBegun} />
        {label && (
          <PaintingLabel
            title={label.title}
            artists={label.artists}
            note={label.creationYear}
            shown={sight !== null}
            onOpen={() => read(true)}
          />
        )}
      </div>
      {label && <HallSheet notice={label} open={isReading} onClose={() => read(false)} />}
    </div>
  );
}

/** « La salle »: every published notice's painting in one 3D room, to walk through freely. */
export function HallRoom({ notices }: { notices: readonly HallNotice[] }) {
  const [canOpen, setCanOpen] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const reopen = useCallback(() => setAttempt(number => number + 1), []);
  const giveUp = useCallback(() => setCanOpen(false), []);

  if (!canOpen) {
    return (
      <FullPageMessage
        title="La salle ne peut pas s’ouvrir"
        actions={
          <Button asChild>
            <Link to="/artworks">Parcourir les notices</Link>
          </Button>
        }
      >
        Votre navigateur n’a pas pu l’afficher en 3D. Les mêmes œuvres vous attendent dans la liste
        des notices.
      </FullPageMessage>
    );
  }

  return <Room key={attempt} notices={notices} onLost={reopen} onFail={giveUp} />;
}
