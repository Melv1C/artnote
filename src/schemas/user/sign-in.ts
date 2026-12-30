import { z } from '@/lib/zod';

import { ResetPasswordSchema } from './password-reset';
import { UserProfileFormSchema } from './profile-form';

export const SignInSchema = z.object({
  email: z.email(),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

const { name } = UserProfileFormSchema.shape;

/** What the server checks of a new account's profile: only the avatar upload sets an image. */
export const SignUpProfileSchema = z.object({ name, image: z.never().optional() });

export const SignUpSchema = z.object({ name, email: z.email() }).and(ResetPasswordSchema);

export type SignInInput = z.infer<typeof SignInSchema>;

export type SignUpInput = z.infer<typeof SignUpSchema>;
