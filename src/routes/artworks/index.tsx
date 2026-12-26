import { createFileRoute, Link } from '@tanstack/react-router';
import { DoorOpen } from 'lucide-react';
import { Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';
import { ArtworkAlbumSkeleton } from '@/features/artworks/components/artwork-album';
import { ArtworksFilter } from '@/features/artworks/components/artworks-filter';
import { ArtworksList } from '@/features/artworks/components/artworks-list';
import { ArtworksSearchSchema, toArtworkFilters } from '@/features/artworks/lib/artwork-search';
import { PermissionGate } from '@/features/auth/components/permission-gate';
import { ShownSeenNotices, useOpenNoticesList } from '@/features/new-notices/hooks/use-new-notices';
import { NotificationsInvitation } from '@/features/notifications/components/notifications';
import { DASHBOARD_PERMISSIONS } from '@/lib/auth/permissions';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';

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

  return (
    <div className="page-width pt-6 pb-10 md:pt-12">
      <header className="mb-6 max-w-2xl md:mb-8">
        <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">Notices</h1>
        <p className="mt-2 text-muted-foreground md:text-lg">
          Chaque notice raconte une œuvre : son sujet, son histoire, et où la voir.
        </p>
        <PermissionGate permissions={DASHBOARD_PERMISSIONS}>
          <Button asChild variant="outline" shape="pill" className="mt-4">
            <Link to="/salle">
              <DoorOpen aria-hidden="true" />
              Entrer dans la salle
            </Link>
          </Button>
        </PermissionGate>
      </header>

      <div className="sticky top-(--header-total) z-30 page-bleed mb-8 bg-background py-3">
        <ArtworksFilter />
      </div>

      <NotificationsInvitation />

      <Suspense fallback={<ArtworkAlbumSkeleton />}>
        <ShownSeenNotices value={shownWith}>
          <ArtworksList resultsPromise={results} isFiltered={isFiltered} />
        </ShownSeenNotices>
      </Suspense>
    </div>
  );
}
