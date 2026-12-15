import { z } from '@/lib/zod';
import { ImageSchema } from '../image/image';
import { PublicPlaceSchema } from './place';

/** A published notice in a place's details on the map: its title and main image. */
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
