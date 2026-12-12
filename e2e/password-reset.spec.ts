import { expect, test, waitForHydration } from './fixtures';

const NEW_PASSWORD = 'un-nouveau-mot-de-passe';

/** The link of the reset email, which Better Auth checks before it opens the reset page. */
const resetLink = (token: string) =>
  `/api/auth/reset-password/${token}?callbackURL=${encodeURIComponent('/reinitialiser-mot-de-passe')}`;

test('a reader resets a forgotten password and signs in with the new one', async ({
  page,
  browser,
  baseURL,
  newReader,
  attemptSignIn,
  db,
}) => {
  // A session on another device, which the reset signs out
  const otherDevice = await browser.newContext({ baseURL });
  const signedIn = await otherDevice.request.post('/api/auth/sign-in/email', {
    data: newReader,
    headers: { origin: baseURL ?? '' },
  });
  expect(signedIn.ok()).toBe(true);

  await page.goto('/');
  await waitForHydration(page);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Mot de passe oublié ?' }).click();
  await dialog.getByLabel('Email').fill(newReader.email);
  await dialog.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(
    dialog.getByText('Si un compte existe pour cette adresse, vous allez recevoir un e-mail.'),
  ).toBeVisible();

  const user = await db.user.findUniqueOrThrow({ where: { email: newReader.email } });
  const { identifier } = await db.verification.findFirstOrThrow({
    where: { value: user.id, identifier: { startsWith: 'reset-password:' } },
  });
  await page.goto(resetLink(identifier.replace('reset-password:', '')));
  await waitForHydration(page);
  await page.getByLabel('Nouveau mot de passe').fill(NEW_PASSWORD);
  await page.getByLabel('Confirmer le mot de passe').fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click();
  await expect(page.getByText('Votre mot de passe a été changé.')).toBeVisible();

  const session = await otherDevice.request.get('/api/auth/get-session');
  expect(await session.json()).toBeNull();
  await otherDevice.close();

  expect((await attemptSignIn(newReader)).ok()).toBe(false);
  const signIn = page.getByRole('dialog', { name: 'Se connecter' });
  await signIn.getByLabel('Email').fill(newReader.email);
  await signIn.getByLabel('Mot de passe').fill(NEW_PASSWORD);
  await signIn.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText('Connexion réussie !')).toBeVisible();
});

test('a wrong reset link shows an error', async ({ page }) => {
  await page.goto(resetLink('un-mauvais-jeton'));
  await expect(page.getByText('Ce lien n’est plus valide.')).toBeVisible();

  // A token Better Auth refuses when the form is sent, such as one that expired meanwhile
  await page.goto('/reinitialiser-mot-de-passe?token=un-mauvais-jeton');
  await waitForHydration(page);
  await page.getByLabel('Nouveau mot de passe').fill(NEW_PASSWORD);
  await page.getByLabel('Confirmer le mot de passe').fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click();
  await expect(page.getByText('Ce lien n’est plus valide.')).toBeVisible();
});
