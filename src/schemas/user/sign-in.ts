import { z } from '@/lib/zod';

import { ResetPasswordSchema } from './password-reset';

export const SignInSchema = z.object({
  email: z.email(),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

export const SignUpSchema = z
  .object({
    name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
    email: z.email(),
  })
  .and(ResetPasswordSchema);

export type SignInInput = z.infer<typeof SignInSchema>;

export type SignUpInput = z.infer<typeof SignUpSchema>;
