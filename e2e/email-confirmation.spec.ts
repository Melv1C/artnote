import { createEmailVerificationToken } from 'better-auth/api';
import { PASSWORD, accounts, expect, test, waitForHydration } from './fixtures';

const SENT = (email: string) =>
  `Nous avons envoyé un lien de confirmation à ${email}. Ouvrez-le pour activer votre compte.`;

/** The confirmation email's link, signed like Better Auth signs it; a negative lifetime has expired. */
async function confirmationLink(
  secret: string,
  user: { id: string; email: string },
  expiresIn = 3600,
) {
  const token = await createEmailVerificationToken(secret, user.email, undefined, expiresIn, {
    userId: user.id,
  });
  return `/api/auth/verify-email?token=${token}&callbackURL=${encodeURIComponent('/?confirmation=email')}`;
}

const secretOf = (env: Record<string, string> | undefined) => {
  if (!env?.BETTER_AUTH_SECRET) throw new Error('playwright.config.ts gives no BETTER_AUTH_SECRET');
  return env.BETTER_AUTH_SECRET;
};

test('a new reader confirms their address before signing in', async ({ page, db }, testInfo) => {
  const email = `confirm-${testInfo.testId}-${Date.now()}@example.com`;

  await page.goto('/');
  await waitForHydration(page);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Créer un compte' }).click();
  await dialog.getByLabel('Nom complet').fill('Lectrice à confirmer');
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await dialog.getByLabel('Confirmer le mot de passe').fill(PASSWORD);
  await dialog.getByRole('button', { name: 'Créer le compte' }).click();
  await expect(dialog.getByText(SENT(email))).toBeVisible();
  const session = await page.request.get('/api/auth/get-session');
  expect(await session.json()).toBeNull();

  // Signing in before confirming is refused, and sends a new link
  await dialog.getByRole('button', { name: 'Se connecter' }).click();
  await dialog.getByLabel('Email').fill(email);
  await dialog.getByLabel('Mot de passe').fill(PASSWORD);
  await dialog.getByRole('button', { name: 'Se connecter' }).click();
  await expect(dialog.getByText(SENT(email))).toBeVisible();

  const user = await db.user.findUniqueOrThrow({ where: { email } });
  await page.goto(await confirmationLink(secretOf(testInfo.config.webServer?.env), user));
  await expect(page.getByText('Adresse email confirmée')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Compte de Lectrice à confirmer' })).toBeVisible();
  expect((await db.user.findUniqueOrThrow({ where: { email } })).emailVerified).toBe(true);
});

test('a wrong or expired confirmation link tells the reader to sign in', async ({
  page,
  db,
}, testInfo) => {
  const expired = 'Ce lien n’est plus valable. Connectez-vous pour en recevoir un nouveau.';
  await page.goto(
    `/api/auth/verify-email?token=un-mauvais-jeton&callbackURL=${encodeURIComponent('/?confirmation=email')}`,
  );
  await expect(page.getByText(expired)).toBeVisible();

  const user = await db.user.findUniqueOrThrow({ where: { email: accounts.user } });
  await page.goto(await confirmationLink(secretOf(testInfo.config.webServer?.env), user, -60));
  await expect(page.getByText(expired)).toBeVisible();
});
