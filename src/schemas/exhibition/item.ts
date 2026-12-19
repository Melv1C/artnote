import { textExcerpt } from '@/lib/text/text-excerpt';
import { z } from '@/lib/zod';
import { ArtistSchema } from '@/schemas/artist/artist';
import { IdSchema } from '@/schemas/common';
import { ImageSchema } from '@/schemas/image/image';
import { PlaceSchema } from '@/schemas/place/place';

const ItemArtistSchema = ArtistSchema.pick({ id: true, firstName: true, lastName: true });

const ItemPlaceSchema = PlaceSchema.pick({ id: true, name: true, city: true, country: true });

/** An item as the dashboard and the reader's page receive it: a painting, or a text when its title is null. */
export const ExhibitionItemSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  text: z.string().nullable(),
  legend: z.string().nullable(),
  source: z.string().nullable(),
  image: ImageSchema.nullable(),
  place: ItemPlaceSchema.nullable(),
  artists: z.object({ artist: ItemArtistSchema }).array(),
});

const ItemFormSchema = z.object({
  id: IdSchema,
  title: z
    .string()
    .trim()
    .min(1, 'Le titre est requis')
    .max(200, 'Le titre est trop long')
    .nullable(),
  text: z.string().max(100_000).nullable(),
  legend: z.string().max(2000).nullable(),
  source: z.string().max(2000).nullable(),
  image: z.object({ id: IdSchema }).nullable(),
  place: z.object({ id: IdSchema }).nullable(),
  artists: z.object({ id: IdSchema }).array().max(50),
});

const hasTitleOrText = ({ title, text }: { title: string | null; text: string | null }) =>
  title !== null || textExcerpt(text) !== null;

const TEXT_REQUIRED = { path: ['text'], error: 'Le texte est requis' };

/** An item as the exhibition form submits it. The form picks its `id`, so its anchor never changes. */
export const ExhibitionItemFormSchema = ItemFormSchema.refine(hasTitleOrText, TEXT_REQUIRED);

/** An item as the form holds it: with the details of its image, place and artists, to show them. */
export const ExhibitionItemEditorSchema = ItemFormSchema.extend({
  image: ImageSchema.nullable(),
  place: ItemPlaceSchema.nullable(),
  artists: ItemArtistSchema.array().max(50),
}).refine(hasTitleOrText, TEXT_REQUIRED);

export type ExhibitionItem = z.infer<typeof ExhibitionItemSchema>;
