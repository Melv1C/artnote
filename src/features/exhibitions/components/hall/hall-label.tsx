import { Link } from '@tanstack/react-router';
import { BookOpenText } from 'lucide-react';

import { artistNames } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import { cn } from '@/lib/utils';
import type { HallNotice } from '@/schemas/artwork/hall';

/** Names the painting the visitor stands before, and leads to its notice. */
export function HallLabel({ notice, shown }: { notice: HallNotice; shown: boolean }) {
  const { artists, title, creationYear } = notice;

  return (
    <Link
      to="/artworks/$artworkId/$slug"
      params={noticeParams(notice)}
      inert={!shown}
      className={cn(
        'pointer-events-auto absolute inset-x-4 bottom-5 mx-auto flex max-w-md items-center gap-4 rounded-2xl bg-background p-4 text-foreground shadow-xl transition duration-500 outline-none focus-visible:ring-3 focus-visible:ring-ring',
        !shown && 'translate-y-10 opacity-0',
      )}
    >
      <span className="min-w-0 flex-1">
        {artists.length > 0 && (
          <span className="block text-sm font-semibold">{artistNames(artists)}</span>
        )}
        <span className="work-title block text-2xl/tight">{title}</span>
        {creationYear && (
          <span className="block text-sm text-muted-foreground">{creationYear}</span>
        )}
      </span>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <BookOpenText className="size-5" aria-hidden="true" />
        <span className="sr-only">Lire la notice</span>
      </span>
    </Link>
  );
}
