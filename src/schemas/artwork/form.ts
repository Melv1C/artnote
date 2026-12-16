import { z } from '@/lib/zod';
import { ArtistSchema } from '@/schemas/artist/artist';
import { ArtworkImageInputSchema } from '@/schemas/artwork-image';
import { IdSchema } from '@/schemas/common';
import { ArtworkStatusSchema } from '@/schemas/enums';
import { ImageSchema } from '@/schemas/image/image';
import { MAX_IMAGES_PER_NOTICE } from '@/schemas/image/limits';
import { PlaceSchema } from '@/schemas/place/place';

const optionalText = (max: number) => z.string().max(max).nullable();
const isUnique = (ids: string[]) => new Set(ids).size === ids.length;

/** What the notice editor submits for create and update. */
export const ArtworkFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Le titre doit comporter au moins 2 caractères')
    .max(255, 'Le titre ne peut pas dépasser 255 caractères'),
  creationYear: optionalText(100),
  medium: optionalText(255),
  dimensions: optionalText(255),
  notice: optionalText(500_000),
  sources: optionalText(100_000),
  status: ArtworkStatusSchema,
  placeId: IdSchema.nullable(),
  images: ArtworkImageInputSchema.array()
    .max(MAX_IMAGES_PER_NOTICE)
    .refine(
      images => isUnique(images.map(image => image.imageId)),
      'Une image est ajoutée deux fois',
    ),
  artistIds: IdSchema.array().max(50).refine(isUnique, 'Un artiste est ajouté deux fois'),
});

export type ArtworkForm = z.infer<typeof ArtworkFormSchema>;

/**
 * The notice editor's state: the form, with each attached image's details for previews, and the
 * chosen artists and place themselves rather than their ids. `toArtworkForm` turns it into the
 * submitted form; `ArtworkFormSchema` then drops the image details on the server.
 */
export const ArtworkEditorSchema = ArtworkFormSchema.omit({
  artistIds: true,
  placeId: true,
}).extend({
  images: ArtworkImageInputSchema.extend({ id: z.string().optional(), image: ImageSchema })
    .array()
    .max(MAX_IMAGES_PER_NOTICE),
  artists: ArtistSchema.pick({ id: true, firstName: true, lastName: true }).array().max(50),
  place: PlaceSchema.pick({ id: true, name: true, city: true, country: true }).nullable(),
});

export type ArtworkEditorValues = z.infer<typeof ArtworkEditorSchema>;

/** What the editor submits: its values, with the chosen artists and place as ids. */
export const toArtworkForm = ({ artists, place, ...values }: ArtworkEditorValues) =>
  ({
    ...values,
    artistIds: artists.map(artist => artist.id),
    placeId: place?.id ?? null,
  }) satisfies ArtworkForm;
