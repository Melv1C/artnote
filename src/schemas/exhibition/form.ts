import { z } from '@/lib/zod';
import { IdSchema } from '@/schemas/common';
import { ExhibitionStatusSchema } from '@/schemas/exhibition/status';

const exhibitionText = z.string().max(100_000).optional();

/** What the exhibition form submits. Empty texts mean "not set". */
export const ExhibitionFormSchema = z.object({
  title: z.string().trim().min(1, 'Le titre est requis').max(200, 'Le titre est trop long'),
  startText: exhibitionText,
  endText: exhibitionText,
  bibliography: exhibitionText,
  status: ExhibitionStatusSchema,
});

export const UpdateExhibitionSchema = ExhibitionFormSchema.extend({ id: IdSchema });

export type ExhibitionForm = z.infer<typeof ExhibitionFormSchema>;
