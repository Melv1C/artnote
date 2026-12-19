import { z } from '@/lib/zod';
import { ExhibitionStatusSchema } from '@/schemas/exhibition/status';

/** An exhibition as the dashboard and the reader's pages receive it. */
export const ExhibitionSchema = z.object({
  id: z.string(),
  title: z.string(),
  startText: z.string().nullable(),
  endText: z.string().nullable(),
  bibliography: z.string().nullable(),
  status: ExhibitionStatusSchema,
  publishedAt: z.date().nullable(),
});

export type Exhibition = z.infer<typeof ExhibitionSchema>;
