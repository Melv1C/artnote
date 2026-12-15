import { z } from '@/lib/zod';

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

export const ForgotPasswordSchema = z.object({ email: z.email() });

export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
