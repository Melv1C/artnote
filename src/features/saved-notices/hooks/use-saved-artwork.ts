import { useQuery } from '@tanstack/react-query';
import { fetchIsArtworkSaved } from '../actions/saved-artwork-queries';

/** React Query keys for saved notices. Invalidate `savedArtworkKeys.all` after a save or removal. */
export const savedArtworkKeys = {
  all: ['saved-artworks'] as const,
  isSaved: (artworkId: string) => [...savedArtworkKeys.all, 'is-saved', artworkId] as const,
};

/** Whether the signed-in account saved this notice. Disabled while signed out. */
export function useIsArtworkSaved(artworkId: string, { enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: savedArtworkKeys.isSaved(artworkId),
    queryFn: () => fetchIsArtworkSaved({ data: artworkId }),
    enabled,
  });
}
