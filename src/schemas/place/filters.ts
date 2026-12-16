import type { z } from '@/lib/zod';
import { SearchPageSchema, SearchTextSchema } from '@/schemas/common';
import { PlaceTypeSchema } from '@/schemas/enums';

export const PlaceFiltersSchema = SearchPageSchema.extend({
  type: PlaceTypeSchema.optional(),
  city: SearchTextSchema.optional(),
  country: SearchTextSchema.optional(),
});

export type PlaceFilters = z.input<typeof PlaceFiltersSchema>;
