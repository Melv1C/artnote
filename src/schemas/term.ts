import { z } from '@/lib/zod';
import { IdSchema, SearchPageSchema } from './common';

export const TermSchema = z.object({
  id: z.string(),
  label: z.string(),
  definition: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdById: z.string(),
  updatedById: z.string(),
});

/** A glossary term as readers see it, in a notice's popover. */
export const PublicTermSchema = TermSchema.pick({ id: true, label: true, definition: true });

/** A glossary term with the number of notices that use it (dashboard). */
export const TermWithUsageSchema = TermSchema.extend({
  /** Notices of every writer, drafts included, that use the term */
  usageCount: z.number(),
});

export const TermFiltersSchema = SearchPageSchema;

/** What the term form submits: a label and a plain text definition for non-specialists. */
export const TermFormSchema = z.object({
  label: z.string().trim().min(1, 'Le libellé est requis').max(80, 'Le libellé est trop long'),
  definition: z
    .string()
    .trim()
    .min(1, 'La définition est requise')
    .max(500, 'La définition est trop longue'),
});

export const UpdateTermSchema = TermFormSchema.extend({ id: IdSchema });

export type Term = z.infer<typeof TermSchema>;
export type PublicTerm = z.infer<typeof PublicTermSchema>;
export type TermWithUsage = z.infer<typeof TermWithUsageSchema>;
export type TermFilters = z.input<typeof TermFiltersSchema>;
