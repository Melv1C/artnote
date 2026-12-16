import { z } from '@/lib/zod';
import { SearchTextSchema, searchParam } from '@/schemas/common';

import { ArtworkSortSchema, SortOrderSchema, DEFAULT_ARTWORK_SORT } from './artwork-sort';

/** Notices per page of the public list: full rows of one, two or three cards. */
export const NOTICES_PAGE_SIZE = 24;

const searchValue = searchParam(z.union([z.string().max(200), z.number()]));

/** Search params of the public notices list (`/artworks`). Invalid values are dropped. */
export const ArtworksSearchSchema = z.object({
  search: searchValue,
  /** A place's exact name, set by the map's "Voir les N notices" link */
  place: searchValue,
  sort: searchParam(ArtworkSortSchema),
  order: searchParam(SortOrderSchema),
  page: searchParam(z.number().int().min(1).max(10_000)),
});

export type ArtworksSearch = z.infer<typeof ArtworksSearchSchema>;

/** Input of `fetchFilteredArtworks`: every filter as a bounded string. */
export const ArtworkFiltersSchema = z.object({
  search: SearchTextSchema.optional(),
  place: SearchTextSchema.optional(),
  sort: ArtworkSortSchema.default(DEFAULT_ARTWORK_SORT.sort),
  order: SortOrderSchema.default(DEFAULT_ARTWORK_SORT.order),
  page: z.number().int().min(1).max(10_000).default(1),
});

type ArtworkFilters = z.input<typeof ArtworkFiltersSchema>;

const str = (value: string | number | undefined) =>
  value === undefined ? undefined : String(value);

export const toArtworkFilters = (search: ArtworksSearch) =>
  ({
    search: str(search.search),
    place: str(search.place),
    sort: search.sort,
    order: search.order,
    page: search.page,
  }) satisfies ArtworkFilters;
