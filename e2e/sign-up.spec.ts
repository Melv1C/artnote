import { expect, PASSWORD, test } from './fixtures';

test('a sign-up follows the profile’s rules: a name of 1 to 255 characters, no image', async ({
  request,
  baseURL,
  db,
}, testInfo) => {
  const email = `sign-up-${testInfo.testId}-${Date.now()}@example.com`;

  const signUp = async (profile: object) =>
    request.post('/api/auth/sign-up/email', {
      data: { email, password: PASSWORD, ...profile },
      headers: { origin: baseURL ?? '' },
    });

  for (const profile of [
    { name: ' ' },
    { name: 'a'.repeat(256) },
    { name: 'Lectrice', image: 'https://example.com/portrait.png' },
  ]) {
    const refused = await signUp(profile);

    expect(refused.status()).toBe(400);

    expect(await db.user.findUnique({ where: { email } })).toBeNull();
  }

  const accepted = await signUp({ name: ` ${'a'.repeat(255)} ` });

  expect(accepted.ok()).toBe(true);

  const { name } = await db.user.findUniqueOrThrow({ where: { email } });

  expect(name).toBe('a'.repeat(255));
});

test('the sign-up form shows the profile’s rules for a name', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Se connecter' }).click();

  const dialog = page.getByRole('dialog');

  await dialog.getByRole('button', { name: 'Créer un compte' }).click();

  await dialog.getByLabel('Nom complet').fill(' ');

  await dialog.getByRole('button', { name: 'Créer le compte' }).click();

  await expect(dialog.getByText('Le nom est requis')).toBeVisible();

  await dialog.getByLabel('Nom complet').fill('a'.repeat(256));

  await expect(dialog.getByText('Le nom est trop long')).toBeVisible();
});

test('Better Auth’s own profile endpoint is off', async ({ page, baseURL, signIn, newReader }) => {
  await signIn(newReader);

  const response = await page.request.post('/api/auth/update-user', {
    data: { name: 'Lectrice' },
    headers: { origin: baseURL ?? '' },
  });

  expect(response.status()).toBe(404);
});
