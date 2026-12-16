import { z } from '@/lib/zod';
import { IdSchema } from '@/schemas/common';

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
