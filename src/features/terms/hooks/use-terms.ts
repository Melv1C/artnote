import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchTerms } from '@/features/terms/actions/term-queries';
import type { TermFilters } from '@/schemas/term/filters';

/** React Query keys for term reads. Invalidate `termKeys.all` after any term mutation. */
export const termKeys = {
  all: ['terms'] as const,
  list: (filters: TermFilters) => [...termKeys.all, 'list', filters] as const,
};

export function useTerms(filters: TermFilters) {
  return useQuery({
    queryKey: termKeys.list(filters),
    queryFn: async () => fetchTerms({ data: filters }),
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
  });
}
