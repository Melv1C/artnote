import { z } from '@/lib/zod';

import { IdSchema } from './common';

/** A moment, in milliseconds since the epoch. */
export const MillisecondsSchema = z.number().int().min(0).max(8.64e15);

/** What a reader has seen (`SeenNotices`): kept in the browser, and sent to sync an account. */
export const SeenNoticesSchema = z.object({
  seenAt: MillisecondsSchema,
  opened: z
    .record(IdSchema, MillisecondsSchema)
    .refine(opened => Object.keys(opened).length <= 200, 'Trop de notices ouvertes'),
});

/** A published notice, as the new notices dot needs it. */
export const PublishedSinceSchema = z.object({ id: z.string(), publishedAt: z.date() });
