import { useQuery } from '@tanstack/react-query';

import { fetchPublishedArtwork } from '@/features/artworks/actions/artwork-queries';

/** A published notice, to read outside its page. Counts no view. */
export function usePublishedArtwork(artworkId: string) {
  return useQuery({
    queryKey: ['published-artwork', artworkId],
    queryFn: async () => fetchPublishedArtwork({ data: artworkId }),
  });
}
