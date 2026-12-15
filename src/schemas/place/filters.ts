import type { z } from '@/lib/zod';
import { SearchPageSchema, SearchTextSchema } from '../common';
import { PlaceTypeSchema } from '../enums';

export const PlaceFiltersSchema = SearchPageSchema.extend({
  type: PlaceTypeSchema.optional(),
  city: SearchTextSchema.optional(),
  country: SearchTextSchema.optional(),
});

export type PlaceFilters = z.input<typeof PlaceFiltersSchema>;
