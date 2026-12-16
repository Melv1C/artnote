import { useQuery } from '@tanstack/react-query';

import {
  fetchIsArtworkSaved,
  fetchSavedArtworks,
} from '@/features/saved-notices/actions/saved-artwork-queries';

/** React Query keys for saved notices. Invalidate `savedArtworkKeys.all` after a save or removal. */
export const savedArtworkKeys = {
  all: ['saved-artworks'] as const,
  isSaved: (userId: string | undefined, artworkId: string) =>
    [...savedArtworkKeys.all, 'is-saved', userId, artworkId] as const,
  list: (userId: string | undefined) => [...savedArtworkKeys.all, 'list', userId] as const,
};

/** Whether the account `userId` saved this notice. Disabled while signed out. */
export function useIsArtworkSaved(userId: string | undefined, artworkId: string) {
  return useQuery({
    queryKey: savedArtworkKeys.isSaved(userId, artworkId),
    queryFn: async () => fetchIsArtworkSaved({ data: artworkId }),
    enabled: Boolean(userId),
  });
}

/** The account `userId`'s saved notices. Disabled while signed out. */
export function useSavedArtworks(userId: string | undefined) {
  return useQuery({
    queryKey: savedArtworkKeys.list(userId),
    queryFn: async () => fetchSavedArtworks(),
    enabled: Boolean(userId),
  });
}
