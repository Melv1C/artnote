import type { z } from '@/lib/zod';
import { SearchPageSchema } from '../common';

export const ArtistFiltersSchema = SearchPageSchema;

export type ArtistFilters = z.input<typeof ArtistFiltersSchema>;
