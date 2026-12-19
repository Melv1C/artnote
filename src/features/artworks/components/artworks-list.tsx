import { Link } from '@tanstack/react-router';
import { SearchX } from 'lucide-react';
import { use, useDeferredValue, useMemo } from 'react';

import { Button } from '@/components/ui/button';
import type { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';
import type { ArtworksSearch } from '@/features/artworks/lib/artwork-search';
import { fromList } from '@/features/artworks/lib/neighbours';
import type { PageInfo } from '@/lib/db/pagination';
import { plural } from '@/lib/text/plural';

import { ArtworkGrid } from './artwork-grid';

interface ArtworksListProps {
  resultsPromise: ReturnType<typeof fetchFilteredArtworks>;
  /** Whether a search narrowed the list, to word the empty state */
  isFiltered: boolean;
  search: ArtworksSearch;
}

export function ArtworksList({ resultsPromise, isFiltered, search }: ArtworksListProps) {
  const current = useMemo(
    () => ({ resultsPromise, isFiltered, search }),
    [resultsPromise, isFiltered, search],
  );

  const deferred = useDeferredValue(current);
  const { artworks, pagination } = use(deferred.resultsPromise);
  const isUpdating = deferred.resultsPromise !== resultsPromise;
  const count = plural(pagination.totalCount, 'notice');

  return (
    <>
      <output className="sr-only">{count}</output>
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
            <ArtworkGrid artworks={artworks} search={fromList(deferred.search)} />
            <Pager {...pagination} />
          </>
        )}
      </div>
    </>
  );
}

const link = (to: number, label: string) => (
  <Button asChild variant="outline" shape="pill">
    <Link to="/artworks" search={prev => ({ ...prev, page: to > 1 ? to : undefined })}>
      {label}
    </Link>
  </Button>
);

function Pager({ page, totalPages, hasMore }: PageInfo) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pages des notices"
      className="mt-12 grid grid-cols-centered items-center gap-4"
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
        <Button asChild variant="outline" shape="pill" className="mt-6">
          <Link to="/artworks" search={{}}>
            Voir toutes les notices
          </Link>
        </Button>
      )}
    </div>
  );
}
