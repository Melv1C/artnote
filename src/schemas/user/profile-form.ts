import { z } from '@/lib/zod';

/** A CV link: https only, so it can be rendered as a link (no `javascript:` hrefs). */
export const CvLinkSchema = z.url({
  protocol: /^https$/u,
  message: 'Le lien doit être une URL https',
});

export const UserProfileFormSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est requis').max(255, 'Le nom est trop long'),
  bio: z.string().max(20_000).optional(),
  cv: z.union([z.literal(''), CvLinkSchema]).optional(),
});

export type UserProfileForm = z.infer<typeof UserProfileFormSchema>;
