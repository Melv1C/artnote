import { useQuery } from '@tanstack/react-query';

import { fetchFilteredArtworks } from '@/features/artworks/actions/artwork-queries';

/** Published notices matching `search`, for an exhibition item's notice picker. */
export function useNoticeOptions(search: string) {
  return useQuery({
    queryKey: ['notices', 'options', search],
    queryFn: async () => {
      const { artworks } = await fetchFilteredArtworks({ data: { search } });

      return artworks;
    },
  });
}
