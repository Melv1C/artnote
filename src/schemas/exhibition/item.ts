import { z } from '@/lib/zod';
import { ArtistSchema } from '@/schemas/artist/artist';
import { IdSchema } from '@/schemas/common';
import { ImageSchema } from '@/schemas/image/image';
import { PlaceSchema } from '@/schemas/place/place';

const ItemNoticeSchema = z.object({ id: z.string(), title: z.string() });

const ItemArtistSchema = ArtistSchema.pick({ id: true, firstName: true, lastName: true });

const ItemPlaceSchema = PlaceSchema.pick({ id: true, name: true, city: true, country: true });

/** An item of an exhibition as the dashboard and the reader's page receive it. */
export const ExhibitionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string().nullable(),
  legend: z.string().nullable(),
  source: z.string().nullable(),
  image: ImageSchema.nullable(),
  artwork: ItemNoticeSchema.nullable(),
  place: ItemPlaceSchema.nullable(),
  artists: z.object({ artist: ItemArtistSchema }).array(),
});

/** An item as the exhibition form submits it. The form picks its `id`, so its anchor never changes. */
export const ExhibitionItemFormSchema = z.object({
  id: IdSchema,
  title: z.string().trim().min(1, 'Le titre est requis').max(200, 'Le titre est trop long'),
  text: z.string().max(100_000).nullable(),
  legend: z.string().max(2000).nullable(),
  source: z.string().max(2000).nullable(),
  image: z.object({ id: IdSchema }).nullable(),
  artwork: z.object({ id: IdSchema }).nullable(),
  place: z.object({ id: IdSchema }).nullable(),
  artists: z.object({ id: IdSchema }).array().max(50),
});

/** An item as the form holds it: with the details of its image, notice, place and artists, to show them. */
export const ExhibitionItemEditorSchema = ExhibitionItemFormSchema.extend({
  image: ImageSchema.nullable(),
  artwork: ItemNoticeSchema.nullable(),
  place: ItemPlaceSchema.nullable(),
  artists: ItemArtistSchema.array().max(50),
});

export type ItemNotice = z.infer<typeof ItemNoticeSchema>;

export type ExhibitionItem = z.infer<typeof ExhibitionItemSchema>;
