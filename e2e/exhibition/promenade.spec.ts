import type { Page } from '@playwright/test';

import { artists, expect, places, test as base, users } from '~/e2e/fixtures';

const IMAGE = 'https://example.com/promenade.png';
const ROOM = '**/assets/furnish-room-*.js';
// WARNING: without a graphics card, as in CI, the room takes seconds to draw
const OPENING = { timeout: 30_000 };
const LOADER = 'Ouverture de la promenade…';
const LONG = Array.from({ length: 30 }, () => '<p>Un long passage entre deux salles.</p>').join('');

const test = base.extend<{ exposition: { id: string; painting: string; long: string } }>({
  exposition: async ({ db }, provide) => {
    const painting = crypto.randomUUID();
    const long = crypto.randomUUID();

    const { id } = await db.exhibition.create({
      data: {
        title: 'Une exposition à parcourir',
        startText: '<p>Le mot d’accueil.</p>',
        endText: '<p>Le mot de la fin.</p>',
        bibliography: '<p>Un ouvrage de référence.</p>',
        status: 'PUBLISHED',
        publishedAt: new Date(),
        writerId: users.admin.id,
        items: {
          create: [
            { id: crypto.randomUUID(), sortOrder: 0, title: 'La première toile' },
            { id: long, sortOrder: 1, text: `${LONG}<p>Les derniers mots.</p>` },
            {
              id: painting,
              sortOrder: 2,
              title: 'La toile du fond',
              text: '<p>Un texte sous la toile.</p>',
              place: { connect: { id: places.groeninge.id } },
              image: { create: { url: IMAGE, width: 1200, height: 900 } },
              artists: { create: { artist: { connect: { id: artists.magritte.id } } } },
            },
          ],
        },
      },
    });

    await provide({ id, painting, long });

    await db.exhibition.delete({ where: { id } });

    await db.image.deleteMany({ where: { url: IMAGE } });
  },
});

const view = (page: Page, name: 'Promenade' | 'Lecture') =>
  page.getByRole('group', { name: 'Présentation' }).getByRole('button', { name });

test('a reader walks through an exposition, then reads on from the same painting', async ({
  page,
  exposition,
}) => {
  await page.goto(`/expositions/${exposition.id}`);

  await expect(view(page, 'Promenade')).toHaveAttribute('aria-pressed', 'true');

  await expect(page.getByText('Faites défiler pour entrer')).toBeVisible();

  await expect(page.getByRole('banner')).toBeHidden();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Une exposition à parcourir');

  await expect(page.getByText('Le mot de la fin.')).toBeAttached();

  await page.goto('/expositions');

  await page.goto(`/expositions/${exposition.id}#${exposition.painting}`);

  await page.getByRole('button', { name: 'La toile du fond' }).click();

  const sheet = page.getByRole('dialog', { name: 'La toile du fond' });

  await expect(sheet.getByText('Un texte sous la toile.')).toBeVisible();

  await sheet.getByRole('button', { name: 'Agrandir l’image' }).click();

  const viewer = page.getByRole('dialog', { name: 'Images de La toile du fond' });

  await expect(viewer.getByRole('button', { name: 'Zoomer', exact: true })).toBeVisible();

  await expect(viewer.getByRole('button', { name: 'Fermer' })).toBeFocused();

  await page.keyboard.press('Escape');

  await expect(viewer).toBeHidden();

  await expect(sheet.getByRole('button', { name: 'Agrandir l’image' })).toBeFocused();

  await sheet.getByRole('button', { name: 'Fermer' }).click();

  await expect(sheet).toBeHidden();

  await view(page, 'Lecture').click();

  await expect(page.getByRole('region', { name: 'La toile du fond' })).toBeInViewport();

  await expect(page.getByRole('heading', { level: 1 })).not.toBeInViewport();

  await expect(page.getByRole('banner')).toBeVisible();

  await view(page, 'Promenade').click();

  await expect(page.getByRole('button', { name: 'La toile du fond' })).toBeVisible(OPENING);

  await view(page, 'Lecture').click();

  await page.reload();

  await expect(view(page, 'Lecture')).toHaveAttribute('aria-pressed', 'true');
});

test('a reader on an iPhone opens the rest of a text too long for the wall', async ({
  page,
  exposition,
}) => {
  await page.goto(`/expositions/${exposition.id}#${exposition.long}`);

  await page.getByRole('button', { name: 'Lire la suite' }).click();

  await expect(page.getByRole('dialog').getByText('Les derniers mots.')).toBeAttached();
});

test('a reader on an iPhone swipes a painting’s text away and stays in front of it', async ({
  page,
  exposition,
}) => {
  await page.goto(`/expositions/${exposition.id}#${exposition.painting}`);

  const label = page.getByRole('button', { name: 'La toile du fond' });

  await label.click();

  const drawer = page.getByRole('dialog', { name: 'La toile du fond' });

  await expect(drawer.getByText('Un texte sous la toile.')).toBeInViewport();

  const walked = await page.evaluate(() => globalThis.scrollY);

  expect(walked).toBeGreaterThan(0);

  await drawer.evaluate(async element =>
    Promise.all(element.getAnimations().map(async ({ finished }) => finished)),
  );

  const { width, height } = page.viewportSize()!;

  const { y } = (await drawer.boundingBox())!;

  await page.mouse.move(width / 2, y + 10);

  await page.mouse.down();

  await page.mouse.move(width / 2, height - 10, { steps: 10 });

  await page.mouse.up();

  await expect(drawer).toBeHidden();

  await expect(label).toBeVisible();

  expect(await page.evaluate(() => globalThis.scrollY)).toBe(walked);
});

test('the conclusion leads to the bibliography', async ({ page, exposition }) => {
  await page.goto(`/expositions/${exposition.id}#conclusion`);

  await page.getByRole('button', { name: 'Bibliographie' }).click();

  await expect(page.getByRole('dialog').getByText('Un ouvrage de référence.')).toBeVisible();
});

test('the title waits on the wall while the room downloads', async ({ page, exposition }) => {
  const { promise: held, resolve: release } = Promise.withResolvers<null>();

  await page.route(ROOM, async route => {
    await held;

    await route.continue();
  });

  await page.goto('/expositions');

  await page.locator(`a[href="/expositions/${exposition.id}"]`).click();

  await expect(page.getByText(LOADER)).toBeVisible();

  release(null);

  await expect(page.getByText(LOADER)).toBeHidden(OPENING);

  await expect(page.getByText('Faites défiler pour entrer')).toBeVisible();
});

test('a room that cannot be downloaded leaves the exposition to read', async ({
  page,
  exposition,
}) => {
  await page.route(ROOM, async route => route.abort());

  await page.goto(`/expositions/${exposition.id}`);

  await expect(page.getByText('Le mot d’accueil.')).toBeVisible();

  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();

  await expect(page.getByText(LOADER)).toHaveCount(0);
});

test.describe('a reader who asks for less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('starts in Lecture and may still walk', async ({ page, exposition }) => {
    await page.goto(`/expositions/${exposition.id}`);

    await expect(view(page, 'Lecture')).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('heading', { level: 1 }).click({ trial: true });

    await expect(page.getByText(LOADER)).toHaveCount(0);

    await view(page, 'Promenade').click();

    await expect(page.getByText('Faites défiler pour entrer')).toBeVisible();
  });
});

test('a browser without 3D only offers Lecture', async ({ page, exposition }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

  await page.goto(`/expositions/${exposition.id}`);

  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();

  await expect(page.getByText('Le mot d’accueil.')).toBeVisible();

  await expect(page.getByRole('group', { name: 'Présentation' })).toHaveCount(0);
});
