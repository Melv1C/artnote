import { createFileRoute } from '@tanstack/react-router';
import { Suspense } from 'react';

import { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';
import { ArtworkGridSkeleton } from '@/features/artworks/components/artwork-grid';
import { ArtworksFilter } from '@/features/artworks/components/artworks-filter';
import { ArtworksList } from '@/features/artworks/components/artworks-list';
import { ArtworksSearchSchema, toArtworkFilters } from '@/features/artworks/lib/artwork-search';
import { ShownSeenNotices, useOpenNoticesList } from '@/features/new-notices/hooks/use-new-notices';
import { NotificationsInvitation } from '@/features/notifications/components/notifications';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';
import { PrototypeList } from '@/prototype/prototype';
import { useRedesign } from '@/prototype/variants';

export const Route = createFileRoute('/artworks/')({
  validateSearch: ArtworksSearchSchema,
  loaderDeps: ({ search }) => toArtworkFilters(search),
  loader: ({ deps }) => ({ results: fetchFilteredArtworks({ data: deps }) }),
  head: () => ({
    meta: pageMeta(
      pageTitle('Toutes les notices'),
      'Explorez toutes les notices sur l’histoire de la peinture disponibles sur ArtNote.',
    ),
  }),
  component: ArtworksPage,
});

function ArtworksPage() {
  const { results } = Route.useLoaderData();
  const { search, place, page = 1 } = Route.useLoaderDeps();
  const isFiltered = Boolean(search || place || page > 1);
  const shownWith = useOpenNoticesList();
  const variant = useRedesign();

  if (variant) {
    return (
      <Suspense fallback={null}>
        <PrototypeList variant={variant} results={results} />
      </Suspense>
    );
  }

  return (
    <div className="page-width pt-6 pb-10 md:pt-12">
      <header className="mb-6 max-w-2xl md:mb-8">
        <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">Notices</h1>
        <p className="mt-2 text-muted-foreground md:text-lg">
          Chaque notice raconte une œuvre : son sujet, son histoire, et où la voir.
        </p>
      </header>

      <div className="sticky top-(--header-total) z-30 page-bleed mb-8 bg-background py-3">
        <ArtworksFilter />
      </div>

      <NotificationsInvitation />

      <Suspense fallback={<ArtworkGridSkeleton />}>
        <ShownSeenNotices value={shownWith}>
          <ArtworksList resultsPromise={results} isFiltered={isFiltered} />
        </ShownSeenNotices>
      </Suspense>
    </div>
  );
}
