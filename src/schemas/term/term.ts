import { z } from '@/lib/zod';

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

export type Term = z.infer<typeof TermSchema>;

export type PublicTerm = z.infer<typeof PublicTermSchema>;

export type TermWithUsage = z.infer<typeof TermWithUsageSchema>;
