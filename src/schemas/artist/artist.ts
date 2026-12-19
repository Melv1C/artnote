import { z } from '@/lib/zod';

export const ArtistSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  birthDate: z.string().nullable(),
  deathDate: z.string().nullable(),
  biography: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdById: z.string(),
  updatedById: z.string(),
});

/** An artist as public pages show it: no audit columns. */
export const PublicArtistSchema = ArtistSchema.omit({ createdById: true, updatedById: true });

const CreditedArtworkSchema = z.object({ id: z.string(), title: z.string() });

/** An artist with the titles of the notices that credit it, and its number of exhibition items, every writer's (dashboard). */
export const ArtistWithRelationsSchema = ArtistSchema.extend({
  artworks: z.array(z.object({ artwork: CreditedArtworkSchema })),
  exhibitionItemCount: z.number().int(),
});

export type Artist = z.infer<typeof ArtistSchema>;

export type ArtistWithRelations = z.infer<typeof ArtistWithRelationsSchema>;
