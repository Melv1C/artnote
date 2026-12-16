import { useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { AuthDialog } from '@/features/auth/components/auth-dialog';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  saveArtwork,
  unsaveArtwork,
} from '@/features/saved-notices/actions/saved-artwork-mutations';
import {
  savedArtworkKeys,
  useIsArtworkSaved,
} from '@/features/saved-notices/hooks/use-saved-artwork';
import { runMutation } from '@/lib/run-mutation';

/** Save the notice for the signed-in account, or remove it. Signed out, it opens the sign-in. */
export function SaveNoticeButton({ artworkId }: { artworkId: string }) {
  const { user, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const { data: saved, isPending } = useIsArtworkSaved(user?.id, artworkId);
  const isSaved = saved === true;
  const [isSaving, setIsSaving] = useState(false);
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);

  const toggle = async () => {
    if (!user) {
      setIsAuthDialogOpen(true);

      return;
    }

    setIsSaving(true);

    await runMutation(
      async () => {
        await (isSaved ? unsaveArtwork : saveArtwork)({ data: artworkId });

        await queryClient.invalidateQueries({ queryKey: savedArtworkKeys.all });
      },
      {
        failure: isSaved
          ? 'La notice n’a pas pu être retirée de vos notices enregistrées'
          : 'La notice n’a pas pu être enregistrée',
      },
    );

    setIsSaving(false);
  };

  return (
    <>
      <Button
        variant="outline"
        shape="pill"
        onClick={() => {
          void toggle();
        }}
        disabled={isLoading || (Boolean(user) && isPending) || isSaving}
      >
        {isSaved ? <BookmarkCheck /> : <Bookmark />}
        {isSaved ? 'Enregistrée' : 'Enregistrer'}
      </Button>
      <AuthDialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen} />
    </>
  );
}
