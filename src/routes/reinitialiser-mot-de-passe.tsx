import { ResetPasswordPage } from '@/features/auth/components/reset-password-page';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';
import { z } from '@/lib/zod';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/reinitialiser-mot-de-passe')({
  validateSearch: z.object({
    token: z.string().max(200).optional().catch(undefined),
    error: z.string().max(200).optional().catch(undefined),
  }),
  // WARNING: the token is in the address: keep the page out of Umami
  staticData: { measured: false },
  head: () => ({
    meta: pageMeta(pageTitle('Nouveau mot de passe'), 'Choisissez un nouveau mot de passe.'),
  }),
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  const { token, error } = Route.useSearch();

  return <ResetPasswordPage token={error ? undefined : token} />;
}
