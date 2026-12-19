import { Link } from '@tanstack/react-router';

import type { NoticeNeighbours } from '@/features/artworks/actions/notice-neighbour-queries';
import type { NoticeSearch } from '@/features/artworks/lib/neighbours';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import { cn } from '@/lib/utils';

/** Links to the previous and next notices. `search` keeps the list the reader came from. */
export function NoticeNeighboursNav({
  neighbours: { previous, next },
  search,
}: {
  neighbours: NoticeNeighbours;
  search: NoticeSearch;
}) {
  if (!previous && !next) {
    return null;
  }

  const link = (notice: typeof previous, label: string, className?: string) =>
    notice && (
      <Link
        to="/artworks/$artworkId/$slug"
        params={noticeParams(notice)}
        search={notice.item ? { item: notice.item } : { ...search, item: undefined }}
        className={cn(
          'group rounded-2xl border bg-card p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring',
          className,
        )}
      >
        <span className="block text-sm text-muted-foreground">{label}</span>
        <span className="work-title mt-1 block text-xl/snug group-hover:underline">
          {notice.title}
        </span>
      </Link>
    );

  return (
    <nav aria-label="Autres notices" className="mt-10 grid gap-4 sm:grid-cols-2">
      {link(previous, 'Notice précédente')}
      {link(next, 'Notice suivante', 'sm:col-start-2 sm:text-right')}
    </nav>
  );
}
