import { z } from '@/lib/zod';
import { SearchTextSchema } from '@/schemas/common';

import { coordinate } from './form';

/** What the place form's address search sends: an address or a place name. */
export const AddressSearchSchema = z.object({
  query: SearchTextSchema.min(1, 'Saisissez une adresse ou un nom de lieu'),
});

/** One address search result: its full label, its position and what it knows of its address. */
export const AddressResultSchema = z.object({
  label: z.string(),
  latitude: coordinate('latitude'),
  longitude: coordinate('longitude'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
});

export type AddressResult = z.infer<typeof AddressResultSchema>;
