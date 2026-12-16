import { z } from '@/lib/zod';
import { UserRoleSchema } from '@/schemas/enums';

/** A user as Better Auth returns it. Private: never send it from a public server function. */
export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  emailVerified: z.boolean(),
  image: z.string().nullish(),
  role: UserRoleSchema,
  bio: z.string().nullish(),
  cv: z.string().nullish(),
  banned: z.boolean().nullish(),
  banReason: z.string().nullish(),
  banExpires: z.coerce.date().nullish(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

/**
 * The signed-in user of a Better Auth session, on the server or in the browser, or null. A user
 * whose row does not fit the schema (e.g. an unknown role) is treated as signed out.
 */
export function parseSessionUser(sessionUser: unknown) {
  if (typeof sessionUser !== 'object' || sessionUser === null) {
    return null;
  }

  const user = UserSchema.safeParse(sessionUser);

  if (!user.success) {
    console.error('Session user does not match UserSchema:', user.error.issues);
  }

  return user.data ?? null;
}

export type User = z.infer<typeof UserSchema>;
