import { Button } from '@/components/ui/button';
import type { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';
import { plural } from '@/lib/text/plural';
import type { PageInfo } from '@/lib/db/pagination';
import { Link } from '@tanstack/react-router';
import { SearchX } from 'lucide-react';
import { use, useDeferredValue, useMemo } from 'react';
import { ArtworkGrid } from './artwork-grid';

interface ArtworksListProps {
  resultsPromise: ReturnType<typeof fetchFilteredArtworks>;
  /** Whether a search narrowed the list, to word the empty state */
  isFiltered: boolean;
}

export function ArtworksList({ resultsPromise, isFiltered }: ArtworksListProps) {
  // A new search or page keeps the current cards on screen, dimmed, instead of the skeleton
  // The promise and whether it was filtered are deferred together, so the empty state words
  // the results on screen, not the search still loading
  const current = useMemo(() => ({ resultsPromise, isFiltered }), [resultsPromise, isFiltered]);
  const deferred = useDeferredValue(current);
  const { artworks, pagination } = use(deferred.resultsPromise);
  const isUpdating = deferred.resultsPromise !== resultsPromise;
  const count = plural(pagination.totalCount, 'notice');

  return (
    <>
      {/* One live region for every result, so a screen reader hears each new count, zero included */}
      <p className="sr-only" role="status">
        {count}
      </p>
      <div
        aria-busy={isUpdating}
        className={isUpdating ? 'opacity-60 transition-opacity' : 'transition-opacity'}
      >
        {artworks.length === 0 ? (
          <EmptyResults isFiltered={deferred.isFiltered} />
        ) : (
          <>
            <p className="mb-6 text-sm text-muted-foreground" aria-hidden="true">
              {count}
            </p>
            <ArtworkGrid artworks={artworks} />
            <Pager {...pagination} />
          </>
        )}
      </div>
    </>
  );
}

/** Links to the next and previous pages, kept in the URL with the search and sort. */
function Pager({ page, totalPages, hasMore }: PageInfo) {
  if (totalPages <= 1) return null;
  const link = (to: number, label: string) => (
    <Button asChild variant="outline" className="rounded-full">
      <Link to="/artworks" search={prev => ({ ...prev, page: to > 1 ? to : undefined })}>
        {label}
      </Link>
    </Button>
  );
  return (
    <nav
      aria-label="Pages des notices"
      className="mt-12 grid grid-cols-[1fr_auto_1fr] items-center gap-4"
    >
      <div>{page > 1 && link(page - 1, 'Précédent')}</div>
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} sur {totalPages}
      </p>
      <div className="text-right">{hasMore && link(page + 1, 'Suivant')}</div>
    </nav>
  );
}

function EmptyResults({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <SearchX className="size-6" aria-hidden="true" />
      </div>
      <h2 className="font-serif text-2xl font-medium">
        {isFiltered ? 'Aucune notice ne correspond' : 'Aucune notice publiée'}
      </h2>
      <p className="mt-2 text-muted-foreground">
        {isFiltered
          ? 'Vérifiez l’orthographe, ou cherchez un artiste ou un musée.'
          : 'Les premières notices arrivent bientôt.'}
      </p>
      {isFiltered && (
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link to="/artworks" search={{}}>
            Voir toutes les notices
          </Link>
        </Button>
      )}
    </div>
  );
}
