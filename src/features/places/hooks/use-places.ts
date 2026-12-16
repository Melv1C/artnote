import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchPlaces } from '@/features/places/actions/place-queries';
import { MAX_PAGE_SIZE } from '@/lib/db/pagination';
import type { PlaceFilters } from '@/schemas/place/filters';

/** React Query keys for place reads. Invalidate `placeKeys.all` after any place mutation. */
export const placeKeys = {
  all: ['places'] as const,
  options: (search: string | undefined) => [...placeKeys.all, 'options', search] as const,
  list: (filters: PlaceFilters) => [...placeKeys.all, 'list', filters] as const,
};

export function usePlaces(filters: PlaceFilters) {
  return useQuery({
    queryKey: placeKeys.list(filters),
    queryFn: async () => fetchPlaces({ data: filters }),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
}

/** Places matching `search`, for the notice editor's place picker. */
export function usePlaceOptions(search?: string) {
  return useQuery({
    queryKey: placeKeys.options(search),
    queryFn: async () => {
      const { places } = await fetchPlaces({ data: { search, limit: MAX_PAGE_SIZE } });

      return places;
    },
    staleTime: 5 * 60 * 1000,
  });
}
