import { ArtworksFilter } from '@/features/artworks/components/artworks-filter';
import { ArtworksList } from '@/features/artworks/components/artworks-list';
import { ArtworkGridSkeleton } from '@/features/artworks/components/artwork-grid';
import { ArtworksSearchSchema, toArtworkFilters } from '@/features/artworks/lib/artwork-search';
import { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';
import {
  PrototypeSwitcher,
  SlotAboveList,
  SlotBesideTitle,
  SlotUnderTitle,
} from '@/features/notifications/components/notifications-prototype';
import { ShownSeenNotices, useOpenNoticesList } from '@/features/new-notices/hooks/use-new-notices';
import { pageMeta, pageTitle } from '@/lib/seo';
import { createFileRoute } from '@tanstack/react-router';
import { Suspense } from 'react';

export const Route = createFileRoute('/artworks/')({
  validateSearch: ArtworksSearchSchema,
  loaderDeps: ({ search }) => toArtworkFilters(search),
  // Not awaited: the list streams in behind its Suspense skeleton
  loader: ({ deps }) => ({ artworks: fetchFilteredArtworks({ data: deps }) }),
  head: () => ({
    meta: pageMeta(
      pageTitle('Toutes les notices'),
      'Explorez toutes les notices sur l’histoire de la peinture disponibles sur ArtNote.',
    ),
  }),
  component: ArtworksPage,
});

function ArtworksPage() {
  const { artworks } = Route.useLoaderData();
  const { search, place } = Route.useLoaderDeps();
  const isFiltered = Boolean(search || place);
  const shownWith = useOpenNoticesList();

  return (
    <div className="page-width pt-6 pb-10 md:pt-12">
      <header className="mb-6 max-w-2xl md:mb-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">Notices</h1>
          <SlotBesideTitle />
        </div>
        <p className="mt-2 text-muted-foreground md:text-lg">
          Chaque notice raconte une œuvre : son sujet, son histoire, et où la voir.
        </p>
        <SlotUnderTitle />
      </header>

      <div className="sticky top-(--header-total) page-bleed z-30 mb-8 bg-background py-3">
        <ArtworksFilter />
      </div>

      <SlotAboveList />
      <PrototypeSwitcher />

      <Suspense fallback={<ArtworkGridSkeleton />}>
        <ShownSeenNotices value={shownWith}>
          <ArtworksList artworksPromise={artworks} isFiltered={isFiltered} />
        </ShownSeenNotices>
      </Suspense>
    </div>
  );
}
