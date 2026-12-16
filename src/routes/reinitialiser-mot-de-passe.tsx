import { createFileRoute } from '@tanstack/react-router';

import { ResetPasswordPage } from '@/features/auth/components/reset-password-page';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';
import { z } from '@/lib/zod';
import { searchParam } from '@/schemas/common';

const ResetSearchSchema = z.object({
  token: searchParam(z.string().max(200)),
  error: searchParam(z.string().max(200)),
});

export const Route = createFileRoute('/reinitialiser-mot-de-passe')({
  validateSearch: ResetSearchSchema,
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
