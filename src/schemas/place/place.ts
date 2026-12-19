import { z } from '@/lib/zod';
import { PlaceTypeSchema } from '@/schemas/enums';

export const PlaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: PlaceTypeSchema,
  address: z.string().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdById: z.string(),
  updatedById: z.string(),
});

/** A place as public pages show it: no audit columns. */
export const PublicPlaceSchema = PlaceSchema.omit({ createdById: true, updatedById: true });

/** A place with its number of notices and of exhibition items, every writer's (dashboard). */
export const PlaceWithRelationsSchema = PlaceSchema.extend({
  noticeCount: z.number().int(),
  exhibitionItemCount: z.number().int(),
});

export type Place = z.infer<typeof PlaceSchema>;

export type PlaceWithRelations = z.infer<typeof PlaceWithRelationsSchema>;
