import { z } from '@/lib/zod';
import { WebLinkSchema, IdSchema } from '../common';
import { PlaceTypeSchema } from '../enums';

/** The largest latitude and longitude, either side of zero. */
export const COORDINATE_LIMITS = { latitude: 90, longitude: 180 } as const;

export const coordinate = (name: keyof typeof COORDINATE_LIMITS) =>
  z
    .number({
      error: issue =>
        issue.input === undefined ? `Position manquante : indiquez la ${name}` : undefined,
    })
    .min(-COORDINATE_LIMITS[name])
    .max(COORDINATE_LIMITS[name]);

// Form inputs send strings; empty means "not set", which the position refuses
const requiredCoordinate = (name: keyof typeof COORDINATE_LIMITS) =>
  z.preprocess(value => {
    if (value === '' || value === null) return undefined;
    return typeof value === 'string' ? Number(value) : value;
  }, coordinate(name));

/** What the place form submits. */
export const PlaceFormSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est requis').max(255, 'Le nom est trop long'),
  // The default message lists the enum's codes, which a writer never sees
  type: z.enum(PlaceTypeSchema.options, 'Le type est requis'),
  address: z.string().max(500).optional(),
  city: z.string().max(255).optional(),
  country: z.string().max(255).optional(),
  latitude: requiredCoordinate('latitude'),
  longitude: requiredCoordinate('longitude'),
  website: z.union([z.literal(''), WebLinkSchema]).optional(),
  description: z.string().max(100_000).optional(),
});

export const UpdatePlaceSchema = PlaceFormSchema.extend({ id: IdSchema });

export type PlaceForm = z.infer<typeof PlaceFormSchema>;
