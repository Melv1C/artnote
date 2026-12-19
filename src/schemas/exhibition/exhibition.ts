import { z } from '@/lib/zod';
import { ExhibitionItemSchema } from '@/schemas/exhibition/item';
import { ExhibitionStatusSchema } from '@/schemas/exhibition/status';
import { ImageSchema } from '@/schemas/image/image';

/** An exhibition as the dashboard and the reader's pages receive it. */
export const ExhibitionSchema = z.object({
  id: z.string(),
  title: z.string(),
  cover: ImageSchema.nullable(),
  startText: z.string().nullable(),
  endText: z.string().nullable(),
  bibliography: z.string().nullable(),
  status: ExhibitionStatusSchema,
  publishedAt: z.date().nullable(),
  items: ExhibitionItemSchema.array(),
});

/** An exhibition in its writer's list. */
export const OwnExhibitionSummarySchema = ExhibitionSchema.pick({
  id: true,
  title: true,
  status: true,
});

/** An exhibition in the readers' list, with the item images its cover may show. */
export const PublishedExhibitionSummarySchema = ExhibitionSchema.pick({
  id: true,
  title: true,
  cover: true,
}).extend({ items: ExhibitionItemSchema.pick({ image: true }).array() });

export type Exhibition = z.infer<typeof ExhibitionSchema>;

export type OwnExhibitionSummary = z.infer<typeof OwnExhibitionSummarySchema>;
