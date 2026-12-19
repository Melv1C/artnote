import { z } from '@/lib/zod';
import { ArtistSchema, PublicArtistSchema } from '@/schemas/artist/artist';
import { ArtworkImageSchema } from '@/schemas/artwork-image';
import { ArtworkStatusSchema } from '@/schemas/enums';
import { PlaceSchema, PublicPlaceSchema } from '@/schemas/place/place';
import { PublicTermSchema } from '@/schemas/term/term';
import { AuthorSchema } from '@/schemas/user/author';

/** A notice as read from the database, with its place, artists and images. */
export const ArtworkSchema = z.object({
  id: z.string(),
  title: z.string(),
  creationYear: z.string().nullable(),
  medium: z.string().nullable(),
  dimensions: z.string().nullable(),
  notice: z.string().nullable(),
  sources: z.string().nullable(),
  status: ArtworkStatusSchema,
  publishedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  writerId: z.string(),
  placeId: z.string().nullable(),
  place: PlaceSchema.nullable(),
  viewCount: z.number().int().min(0),
  lastViewedAt: z.date().nullable(),
  images: ArtworkImageSchema.array(),
  artists: z.object({ artist: ArtistSchema }).array(),
});

/**
 * A notice as public pages read it: its writer's public profile, and no internal columns
 * (writer id, view counters, audit ids of its place and artists). Parsing drops them.
 */
export const PublicArtworkSchema = ArtworkSchema.omit({
  writerId: true,
  viewCount: true,
  lastViewedAt: true,
}).extend({
  place: PublicPlaceSchema.nullable(),
  artists: z.object({ artist: PublicArtistSchema }).array(),
  writer: AuthorSchema,
});

const ExhibitionLinkSchema = z.object({ id: z.string(), title: z.string() });

/**
 * A notice for its page or its preview: with the glossary terms it marks, for their
 * popovers, and the published exhibitions it belongs to.
 */
export const PublicArtworkDetailSchema = PublicArtworkSchema.extend({
  terms: z
    .object({ term: PublicTermSchema })
    .transform(({ term }) => term)
    .array(),
  exhibitionItems: z
    .object({ exhibition: ExhibitionLinkSchema })
    .transform(({ exhibition }) => exhibition)
    .array(),
});

export type Artwork = z.infer<typeof ArtworkSchema>;

export type PublicArtwork = z.infer<typeof PublicArtworkSchema>;

export type PublicArtworkDetail = z.infer<typeof PublicArtworkDetailSchema>;
