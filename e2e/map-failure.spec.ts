import { expect, places, test } from './fixtures';

const OPENFREEMAP = 'https://tiles.openfreemap.org/**';

test.describe('the map of places when OpenFreeMap fails', () => {
  const unavailable = 'La carte ne peut pas s’afficher sur cet appareil.';

  test('says so at once when OpenFreeMap refuses the style, and logs it', async ({ page }) => {
    await page.route(OPENFREEMAP, async route => route.fulfill({ status: 503 }));

    const logged = page.waitForEvent('console', message =>
      message.text().startsWith('Loading the map failed:'),
    );

    await page.goto('/carte');

    await expect(page.getByText(unavailable)).toBeVisible();

    await logged;
  });

  test('says so after 10 seconds when OpenFreeMap never answers', async ({ page }) => {
    await page.route(OPENFREEMAP, () => 'left unanswered');

    await page.goto('/');

    const asked = page.waitForRequest(OPENFREEMAP);

    // WARNING: `goto` waits for an idle network, which a silent request never gives
    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('link', { name: 'Carte' })
      .click();

    await asked;

    await expect(page.getByText(unavailable)).toBeVisible({ timeout: 15_000 });
  });

  test('keeps the map when a tile is missing or the other theme’s style fails', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });

    await page.route(OPENFREEMAP, async route => route.fulfill({ status: 404 }));

    await page.route('**/styles/positron', async route =>
      route.fulfill({
        json: {
          version: 8,
          sources: {
            land: { type: 'vector', tiles: ['https://tiles.openfreemap.org/{z}/{x}/{y}.pbf'] },
          },
          layers: [{ id: 'land', type: 'line', source: 'land', 'source-layer': 'land' }],
        },
      }),
    );

    const missingTile = page.waitForResponse(/openfreemap.*\.pbf$/u);

    await page.goto('/carte');

    await missingTile;

    const marker = page.getByRole('button', { name: `${places.saintBavo.name} : 1 notice` });

    await expect(marker).toBeVisible();

    const failedStyle = page.waitForResponse('**/styles/fiord');

    await page.getByRole('button', { name: 'Passer au thème sombre' }).click();

    await failedStyle;

    await expect(page.getByRole('button', { name: 'Passer au thème clair' })).toBeVisible();

    await expect(marker).toBeVisible();
  });
});

test.describe('the position map when OpenFreeMap fails', () => {
  const unavailable = 'Carte indisponible : saisissez la latitude et la longitude.';

  test('a writer still finds an address, corrects the position and saves the place', async ({
    page,
    signIn,
  }) => {
    await page.route(OPENFREEMAP, async route => route.fulfill({ status: 503 }));

    await page.route(
      url => url.pathname.startsWith('/_serverFn/') && url.search.includes('Curtius'),
      async route =>
        route.fulfill({
          json: {
            result: [{ label: 'Grand Curtius, Liège', latitude: 50.6475, longitude: 5.5832 }],
          },
        }),
    );

    await signIn('admin');

    await page.goto('/dashboard/places/create');

    await expect(page.getByText(unavailable)).toBeVisible();

    await page.getByLabel('Nom *').fill('[QA] Musée sans carte');

    await page.getByRole('combobox', { name: 'Type *' }).click();

    await page.getByRole('option', { name: 'Musée' }).click();

    await page.getByRole('searchbox', { name: 'Adresse ou nom du lieu' }).fill('Curtius');

    await page.getByRole('button', { name: 'Rechercher' }).click();

    await page.getByRole('button', { name: 'Grand Curtius, Liège' }).click();

    await expect(page.getByLabel('Latitude *')).toHaveValue('50.6475');

    await page.getByLabel('Longitude *').fill('5.5833');

    await page.getByRole('button', { name: 'Créer' }).click();

    await expect(page.getByText('Lieu créé')).toBeVisible();
  });

  test('says so after 10 seconds when OpenFreeMap never answers', async ({ page, signIn }) => {
    await page.route(OPENFREEMAP, () => 'left unanswered');

    await signIn('admin');

    await page.goto('/dashboard/places');

    const asked = page.waitForRequest(OPENFREEMAP);

    // WARNING: `goto` waits for an idle network, which a silent request never gives
    await page.getByRole('link', { name: 'Nouveau lieu' }).click();

    await asked;

    await expect(page.getByText(unavailable)).toBeVisible({ timeout: 15_000 });
  });
});
