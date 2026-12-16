import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Bookmark, BookmarkX } from 'lucide-react';

import { FullPageMessage } from '@/components/full-page-message';
import { Button } from '@/components/ui/button';
import { ArtworkGrid, ArtworkGridSkeleton } from '@/features/artworks/components/artwork-grid';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { unsaveArtwork } from '@/features/saved-notices/actions/saved-artwork-mutations';
import {
  savedArtworkKeys,
  useSavedArtworks,
} from '@/features/saved-notices/hooks/use-saved-artwork';
import { runMutation } from '@/lib/run-mutation';
import type { PublicArtwork } from '@/schemas/artwork/artwork';

/** The signed-in account's saved notices, each with a way to remove it. */
export function SavedNoticesPage() {
  const { user, isLoading } = useAuth();
  const { data: artworks } = useSavedArtworks(user?.id);

  if (!isLoading && !user) {
    return (
      <FullPageMessage title="Connectez-vous">
        Vos notices enregistrées s’affichent une fois connecté, avec le bouton « Se connecter » en
        haut de la page.
      </FullPageMessage>
    );
  }

  return (
    <div className="page-width pt-6 pb-10 md:pt-12">
      <header className="mb-8 max-w-2xl">
        <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">
          Notices enregistrées
        </h1>
        <p className="mt-2 text-muted-foreground md:text-lg">
          Les notices que vous avez gardées pour les retrouver.
        </p>
      </header>
      {!artworks && <ArtworkGridSkeleton />}
      {artworks?.length === 0 && <EmptySavedNotices />}
      {artworks && artworks.length > 0 && (
        <ArtworkGrid
          artworks={artworks}
          renderAction={artwork => <RemoveButton artwork={artwork} />}
        />
      )}
    </div>
  );
}

function RemoveButton({ artwork }: { artwork: PublicArtwork }) {
  const queryClient = useQueryClient();

  const remove = async () =>
    runMutation(
      async () => {
        await unsaveArtwork({ data: artwork.id });

        await queryClient.invalidateQueries({ queryKey: savedArtworkKeys.all });
      },
      { failure: 'La notice n’a pas pu être retirée de vos notices enregistrées' },
    );

  return (
    <Button
      variant="ghost-muted"
      size="sm"
      shape="pill"
      className="mt-2"
      aria-label={`Retirer ${artwork.title}`}
      onClick={() => {
        void remove();
      }}
    >
      <BookmarkX />
      Retirer
    </Button>
  );
}

function EmptySavedNotices() {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Bookmark className="size-6" aria-hidden="true" />
      </div>
      <h2 className="font-serif text-2xl font-medium">Aucune notice enregistrée</h2>
      <p className="mt-2 text-muted-foreground">
        Sur une notice, le bouton « Enregistrer » la garde ici.
      </p>
      <Button asChild variant="outline" shape="pill" className="mt-6">
        <Link to="/artworks" search={{}}>
          Voir les notices
        </Link>
      </Button>
    </div>
  );
}
