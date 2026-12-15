import { z } from '@/lib/zod';

/** The public face of a user, e.g. a notice's writer. Safe for public server functions. */
export const AuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});

/** Prisma `select` that matches `AuthorSchema`. */
export const authorSelect = { id: true, name: true, image: true } as const;
