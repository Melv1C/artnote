import { z } from '@/lib/zod';
import { IdSchema } from '@/schemas/common';
import { ExhibitionItemEditorSchema, ExhibitionItemFormSchema } from '@/schemas/exhibition/item';
import { ExhibitionStatusSchema } from '@/schemas/exhibition/status';
import { ImageSchema } from '@/schemas/image/image';

const exhibitionText = z.string().max(100_000).optional();

/** What the exhibition form submits. Empty texts mean "not set". */
export const ExhibitionFormSchema = z.object({
  title: z.string().trim().min(1, 'Le titre est requis').max(200, 'Le titre est trop long'),
  cover: z.object({ id: IdSchema }).nullable(),
  startText: exhibitionText,
  endText: exhibitionText,
  bibliography: exhibitionText,
  status: ExhibitionStatusSchema,
  items: ExhibitionItemFormSchema.array().max(100),
});

export const UpdateExhibitionSchema = ExhibitionFormSchema.extend({ id: IdSchema });

/** The form's state. `ExhibitionFormSchema` drops the extra image, notice, place and artist details on the server. */
export const ExhibitionEditorSchema = ExhibitionFormSchema.extend({
  cover: ImageSchema.nullable(),
  items: ExhibitionItemEditorSchema.array().max(100),
});

export type ExhibitionEditorValues = z.infer<typeof ExhibitionEditorSchema>;

export type ExhibitionForm = z.infer<typeof ExhibitionFormSchema>;
