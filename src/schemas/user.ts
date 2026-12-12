import { z } from '@/lib/zod';
import { IdSchema, UserRoleSchema } from './common';

/** Why `deleteUser` refuses an account that notices or audit ids still reference */
export const USER_HAS_CONTENT_ERROR =
  'Cet utilisateur a écrit des notices ou modifié des artistes, lieux, termes ou images : il ne peut pas être supprimé. Suspendez-le plutôt.';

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
  // Admin plugin fields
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
export function parseSessionUser(sessionUser: unknown): User | null {
  if (!sessionUser) return null;
  const user = UserSchema.safeParse(sessionUser);
  if (!user.success) console.error('Session user does not match UserSchema:', user.error.issues);
  return user.data ?? null;
}

/** The public face of a user, e.g. a notice's writer. Safe for public server functions. */
export const AuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});

/** Prisma `select` that matches `AuthorSchema`. */
export const authorSelect = { id: true, name: true, image: true } as const;

/** A CV link: https only, so it can be rendered as a link (no `javascript:` hrefs). */
export const CvLinkSchema = z.url({
  protocol: /^https$/,
  message: 'Le lien doit être une URL https',
});

export const UserProfileFormSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est requis').max(255, 'Le nom est trop long'),
  bio: z.string().max(20_000).optional(),
  cv: z.union([z.literal(''), CvLinkSchema]).optional(),
});

export const SignInSchema = z.object({
  email: z.email(),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

/** How long an admin may act as another account. */
export const IMPERSONATION_SECONDS = 60 * 60;

/** How long a suspension lasts: Better Auth lifts it after that. */
export const SUSPENSION_SECONDS = 7 * 24 * 60 * 60;

/** The shortest password an account may have: Better Auth enforces it, the form says it first. */
export const MIN_PASSWORD_LENGTH = 8;

/** A new password and its confirmation, at sign-up and on a reset. */
export const ResetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`,
      ),
    confirmPassword: z.string(),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

export const SignUpSchema = z
  .object({
    name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
    email: z.email(),
  })
  .and(ResetPasswordSchema);

export const ForgotPasswordSchema = z.object({ email: z.email() });

export const UserIdSchema = z.object({ userId: IdSchema });

export const SetUserRoleSchema = UserIdSchema.extend({ role: UserRoleSchema });

export const BanUserSchema = UserIdSchema.extend({
  banReason: z.string().max(500).optional(),
});

export type User = z.infer<typeof UserSchema>;
export type UserProfileForm = z.infer<typeof UserProfileFormSchema>;
export type SignInInput = z.infer<typeof SignInSchema>;
export type SignUpInput = z.infer<typeof SignUpSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
