import type { z } from '@/lib/zod';
import { IdSchema, searchParam } from '@/schemas/common';

import {
  ArtworkFiltersSchema,
  ArtworksSearchSchema,
  type ArtworksSearch,
  toArtworkFilters,
} from './artwork-search';
import { DEFAULT_ARTWORK_SORT } from './artwork-sort';

/**
 * Search params of a notice's page: where the reader came from. Either the exhibition item, or the
 * notices list's filters and sort. None of them: from elsewhere.
 */
export const NoticeSearchSchema = ArtworksSearchSchema.omit({ page: true }).extend({
  item: searchParam(IdSchema),
});

export type NoticeSearch = z.infer<typeof NoticeSearchSchema>;

/** The search params of a link from the notices list to one of its notices. */
export const fromList = ({ search, place, sort, order }: ArtworksSearch) =>
  ({
    search,
    place,
    sort: sort ?? DEFAULT_ARTWORK_SORT.sort,
    order: order ?? DEFAULT_ARTWORK_SORT.order,
  }) satisfies NoticeSearch;

/** Input of `fetchNoticeNeighbours`. */
export const NoticeNeighboursSchema = ArtworkFiltersSchema.omit({ page: true }).extend({
  artworkId: IdSchema,
  item: IdSchema.optional(),
});

/** Without a list's sort, the notices follow each other by publication date, newest first. */
export const toNeighboursInput = (artworkId: string, { item, ...search }: NoticeSearch) =>
  ({
    ...toArtworkFilters(search.sort ? search : { sort: 'published', order: 'desc' }),
    artworkId,
    item,
  }) satisfies z.input<typeof NoticeNeighboursSchema>;

/** The closest entries around `index` that are another notice: an exhibition may repeat one. */
export function neighbours<T extends { id: string }>(entries: T[], index: number) {
  const id = entries[index]?.id;

  if (id === undefined) {
    return { previous: undefined, next: undefined };
  }

  return {
    previous: entries.slice(0, index).findLast(entry => entry.id !== id),
    next: entries.slice(index + 1).find(entry => entry.id !== id),
  };
}
