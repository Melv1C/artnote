import { z } from '@/lib/zod';

export const ArtworkSortSchema = z.enum(['title', 'artist', 'year', 'published']);

export const SortOrderSchema = z.enum(['asc', 'desc']);

export type ArtworkSort = z.infer<typeof ArtworkSortSchema>;

export type SortOrder = z.infer<typeof SortOrderSchema>;

/** The public list's order when the URL gives none. */
export const DEFAULT_ARTWORK_SORT = { sort: 'title', order: 'asc' } as const satisfies {
  sort: ArtworkSort;
  order: SortOrder;
};
