import { Link } from '@tanstack/react-router';
import { ArrowLeft, BookOpenText, Footprints } from 'lucide-react';
import { useCallback, useState } from 'react';

import { Button } from '@/components/ui/button';
import type { ReaderExhibition } from '@/features/exhibitions/actions/reader-exhibition';
import {
  type ExhibitionView,
  useExhibitionView,
} from '@/features/exhibitions/hooks/use-exhibition-view';

import { ExhibitionReading } from './exhibition-reading';
import { Promenade } from './promenade/promenade';
import { RoomLoader } from './promenade/room-loader';

const VIEWS = [
  { value: 'promenade', name: 'Promenade', Icon: Footprints },
  { value: 'lecture', name: 'Lecture', Icon: BookOpenText },
] as const;

function ViewSwitch({
  view,
  onChange,
}: {
  view: ExhibitionView;
  onChange: (view: ExhibitionView) => void;
}) {
  return (
    <fieldset
      aria-label="Présentation"
      className="pointer-events-auto flex gap-1 rounded-full border bg-background p-1 shadow-md"
    >
      {VIEWS.map(({ value, name, Icon }) => (
        <Button
          key={value}
          type="button"
          size="sm"
          shape="pill"
          variant={view === value ? 'default' : 'ghost-muted'}
          aria-pressed={view === value}
          onClick={() => {
            if (view !== value) {
              onChange(value);
            }
          }}
        >
          <Icon aria-hidden="true" />
          {name}
        </Button>
      ))}
    </fieldset>
  );
}

/**
 * An exhibition to walk through (« Promenade ») or to read (« Lecture »). The page to read is
 * always there, for screen readers and search engines: the promenade only hides it from sight.
 */
export function ExhibitionViews({ exhibition }: { exhibition: ReaderExhibition }) {
  const { view, canWalk, place, change, readFrom, stayOut } = useExhibitionView(exhibition);
  const isReading = view === 'lecture';
  const [room, setRoom] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const reopen = useCallback(() => setRoom(number => number + 1), []);

  return (
    <>
      {isReading && canWalk && (
        <div className="pointer-events-none sticky top-(--header-total) z-30 flex justify-center pt-3">
          <ViewSwitch view={view} onChange={change} />
        </div>
      )}
      {!view && <div data-promenade="" className="h-svh bg-room" />}
      {view === 'promenade' && <RoomLoader exhibition={exhibition} shown={!isOpen} />}
      {view === 'promenade' && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-safe">
            <div className="flex items-center justify-between px-3 pt-3">
              <div className="pointer-events-auto rounded-full bg-background shadow-md">
                <Button asChild variant="outline" size="icon" shape="pill">
                  <Link to="/expositions" aria-label="Toutes les expositions">
                    <ArrowLeft aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <ViewSwitch view={view} onChange={change} />
              <span className="size-10 md:size-9" />
            </div>
          </div>
          <Promenade
            key={room}
            exhibition={exhibition}
            place={place}
            onOpenChange={setIsOpen}
            onLost={reopen}
            onUnsupported={stayOut}
          />
        </>
      )}
      <div
        className={isReading ? undefined : 'sr-only'}
        onFocus={event => {
          if (view === 'promenade') {
            readFrom(event.target.closest('article > [id]')?.id);
          }
        }}
      >
        <ExhibitionReading exhibition={exhibition} />
      </div>
    </>
  );
}
