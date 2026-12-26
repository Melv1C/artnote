import type { z } from '@/lib/zod';
import { ImageSchema } from '@/schemas/image/image';

import { PublicArtworkSchema } from './artwork';

/** A published notice as « La salle » hangs it: its main image, and what its cartel says. */
export const HallNoticeSchema = PublicArtworkSchema.pick({
  id: true,
  title: true,
  creationYear: true,
  dimensions: true,
  artists: true,
}).extend({ image: ImageSchema });

export type HallNotice = z.infer<typeof HallNoticeSchema>;
