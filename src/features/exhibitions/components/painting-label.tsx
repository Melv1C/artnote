import { Plus } from 'lucide-react';

import { artistNames } from '@/features/artworks/lib/artwork-display';
import { cn } from '@/lib/utils';
import type { ExhibitionItem } from '@/schemas/exhibition/item';

/** Names the painting a visitor stands before, in the promenade and in « La salle », and opens its text. */
export function PaintingLabel({
  title,
  artists,
  note,
  shown,
  onOpen,
}: Pick<ExhibitionItem, 'title' | 'artists'> & {
  /** The line under the title */
  note?: string | null;
  shown: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      inert={!shown}
      onClick={onOpen}
      className={cn(
        'pointer-events-auto absolute inset-x-4 bottom-5 mx-auto flex max-w-md cursor-pointer items-center gap-4 rounded-2xl bg-background p-4 text-left text-foreground shadow-xl transition duration-500 outline-none focus-visible:ring-3 focus-visible:ring-ring',
        !shown && 'translate-y-10 opacity-0',
      )}
    >
      <span className="min-w-0 flex-1">
        {artists.length > 0 && (
          <span className="block text-sm font-semibold">{artistNames(artists)}</span>
        )}
        <span className="work-title block text-2xl/tight">{title}</span>
        {note && <span className="block text-sm text-muted-foreground">{note}</span>}
      </span>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <Plus className="size-5" aria-hidden="true" />
        <span className="sr-only">Lire le texte</span>
      </span>
    </button>
  );
}
