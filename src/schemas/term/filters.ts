import type { z } from '@/lib/zod';
import { SearchPageSchema } from '../common';

export const TermFiltersSchema = SearchPageSchema;

export type TermFilters = z.input<typeof TermFiltersSchema>;
