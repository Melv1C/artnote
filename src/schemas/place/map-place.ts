import { z } from '@/lib/zod';
import { ImageSchema } from '@/schemas/image/image';

import { PublicPlaceSchema } from './place';

const MapNoticeSchema = z.object({
  id: z.string(),
  title: z.string(),
  image: ImageSchema.nullable(),
});

/**
 * A place on the public map: its public fields, its number of published notices and the first of
 * them, newest first.
 */
export const MapPlaceSchema = PublicPlaceSchema.extend({
  noticeCount: z.number().int().positive(),
  notices: MapNoticeSchema.array(),
});

export type MapPlace = z.infer<typeof MapPlaceSchema>;
