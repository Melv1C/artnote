import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchArtists } from '@/features/artists/actions/artist-queries';
import { MAX_PAGE_SIZE } from '@/lib/db/pagination';
import type { ArtistFilters } from '@/schemas/artist/filters';

/** React Query keys for artist reads. Invalidate `artistKeys.all` after any artist mutation. */
export const artistKeys = {
  all: ['artists'] as const,
  options: (search: string | undefined) => [...artistKeys.all, 'options', search] as const,
  list: (filters: ArtistFilters) => [...artistKeys.all, 'list', filters] as const,
};

export function useArtists(filters: ArtistFilters) {
  return useQuery({
    queryKey: artistKeys.list(filters),
    queryFn: async () => fetchArtists({ data: filters }),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
}

/** Artists matching `search`, for the notice editor's artist picker. */
export function useArtistOptions(search?: string) {
  return useQuery({
    queryKey: artistKeys.options(search),
    queryFn: async () => {
      const { artists } = await fetchArtists({ data: { search, limit: MAX_PAGE_SIZE } });

      return artists;
    },
    staleTime: 5 * 60 * 1000,
  });
}
