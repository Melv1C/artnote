import type { Locator, Page } from '@playwright/test';

import { expect, images, lambDetail, notices, test, users } from '~/e2e/fixtures';

const ROUNDING = 0.5;

async function expectDetailInView(
  { viewer, caption, image }: { viewer: Locator; caption: Locator; image: Locator },
  region: { x: number; y: number; w: number; h: number },
) {
  await expect(caption).toBeVisible();

  await expect(async () => {
    const box = (await image.boundingBox())!;

    const screen = (await viewer.boundingBox())!;

    const top = (await viewer.getByRole('button', { name: 'Fermer' }).boundingBox())!;

    const bottom = (await caption.boundingBox())!;

    const previous = viewer.getByRole('button', { name: 'Image précédente' });
    const next = viewer.getByRole('button', { name: 'Image suivante' });

    const left = (await previous.count())
      ? (await previous.boundingBox())!
      : { ...screen, width: 0 };

    const right = (await next.count()) ? (await next.boundingBox())!.x : screen.x + screen.width;

    expect(box.width).toBeGreaterThan(screen.width);
    expect(box.y + box.height * region.y).toBeGreaterThanOrEqual(top.y + top.height - ROUNDING);
    expect(box.y + box.height * (region.y + region.h)).toBeLessThanOrEqual(bottom.y + ROUNDING);
    expect(box.x + box.width * region.x).toBeGreaterThanOrEqual(left.x + left.width - ROUNDING);
    expect(box.x + box.width * (region.x + region.w)).toBeLessThanOrEqual(right + ROUNDING);
  }).toPass({ timeout: 5000 });
}

test('a reader opens the seeded detail and the viewer zooms on it', async ({ page }) => {
  await page.goto(`/artworks/${notices.lamb.id}`);

  const detail = page.getByRole('button', { name: 'l’Agneau sur un autel' });

  await detail.click();

  const viewer = page.getByRole('dialog');
  const caption = viewer.getByText('Détail : l’Agneau sur un autel');

  await expect(caption).toBeVisible();

  const image = viewer.getByRole('img', { name: 'Le retable de Gand ouvert' });

  await expect
    .poll(async () => {
      const box = await image.boundingBox();

      return box?.width ?? 0;
    })
    .toBeGreaterThan(page.viewportSize()!.width * 2);

  await viewer.getByRole('button', { name: 'Voir l’œuvre entière' }).click();

  await expect(caption).toHaveCount(0);

  await expect
    .poll(async () => {
      const box = await image.boundingBox();

      return box?.width ?? Infinity;
    })
    .toBeLessThanOrEqual(page.viewportSize()!.width);

  await page.keyboard.press('Escape');

  await detail.focus();

  await page.keyboard.press('Enter');

  await expect(caption).toBeVisible();

  await viewer.getByRole('button', { name: 'Dézoomer' }).click();

  await expect(caption).toHaveCount(0);
});

test('a zoomed detail shows whole between the controls, and a reader leaves it by key or swipe', async ({
  page,
  db,
}) => {
  const { admin } = users;

  const second = await db.image.create({ data: { url: images.lamb.url, alt: 'Le retable fermé' } });

  const region = { x: 0.4, y: 0.3, w: 0.2, h: 0.4 };

  const artwork = await db.artwork.create({
    data: {
      title: `Notice au grand détail ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      notice: `<p>Voyez <span data-detail-image="${images.lamb.id}" data-detail-region="${Object.values(region).join(',')}">le panneau central</span>.</p>`,
      images: {
        create: [images.lamb.id, second.id].map((imageId, sortOrder) => ({
          imageId,
          sortOrder,
          isMain: sortOrder === 0,
        })),
      },
    },
  });

  try {
    await page.goto(`/artworks/${artwork.id}`);

    const passage = page.getByRole('button', { name: 'le panneau central' });
    const viewer = page.getByRole('dialog');
    const caption = viewer.getByText('Détail : le panneau central');
    const image = viewer.getByRole('img', { name: images.lamb.alt });

    for (const size of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);

      await passage.click();

      await expectDetailInView({ viewer, caption, image }, region);

      await page.keyboard.press('ArrowRight');

      await expect(caption).toHaveCount(0);

      await expect(viewer.getByText('2 / 2')).toBeVisible();

      await page.keyboard.press('Escape');

      await expect(viewer).toBeHidden();

      await expect(passage).toBeFocused();
    }

    await passage.click();

    await expect(caption).toBeVisible();

    const box = (await viewer.boundingBox())!;

    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);

    await page.mouse.down();

    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 10 });

    await page.mouse.up();

    await expect(caption).toHaveCount(0);

    await expect(viewer.getByText('2 / 2')).toBeVisible();
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });

    await db.image.delete({ where: { id: second.id } });
  }
});

async function expectLambDetailTwice(page: Page, settle = 0) {
  await page.goto(`/artworks/${notices.lamb.id}`);

  const passage = page.getByRole('button', { name: 'l’Agneau sur un autel' });
  const viewer = page.getByRole('dialog');
  const caption = viewer.getByText('Détail : l’Agneau sur un autel');
  const image = viewer.getByRole('img', { name: images.lamb.alt });

  for (const close of ['Escape', 'Fermer']) {
    await passage.click();

    await expect
      .poll(async () => image.evaluate((img: HTMLImageElement) => img.complete))
      .toBe(true);

    // oxlint-disable-next-line playwright/no-wait-for-timeout -- let a late size callback land before checking where the view settled
    await page.waitForTimeout(settle);

    await expectDetailInView({ viewer, caption, image }, lambDetail);

    await (close === 'Escape'
      ? page.keyboard.press('Escape')
      : viewer.getByRole('button', { name: 'Fermer' }).click());

    await expect(viewer).toBeHidden();
  }
}

test('a reader on an iPhone opens the same detail twice and lands on it both times', async ({
  page,
}) => {
  await expectLambDetailTwice(page, 300);
});

test('a detail lands on it when the image loads before the viewer first measures its size', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Observer = globalThis.ResizeObserver;

    // oxlint-disable-next-line landmines/no-test-doubles -- the only way to order the two events (#267)
    globalThis.ResizeObserver = class extends Observer {
      public constructor(onResize: ResizeObserverCallback) {
        super((entries, observer) => {
          setTimeout(() => {
            onResize(entries, observer);
          }, 500);
        });
      }
    };
  });

  await expectLambDetailTwice(page, 1000);
});

test('a detail at the edge of the painting keeps the painting over that side of the screen', async ({
  page,
  db,
}) => {
  const { admin } = users;
  const region = { x: 0, y: 0.45, w: 0.1, h: 0.1 };

  const artwork = await db.artwork.create({
    data: {
      title: `Notice au détail du bord ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      notice: `<p>Voyez <span data-detail-image="${images.lamb.id}" data-detail-region="${Object.values(region).join(',')}">le volet gauche</span>.</p>`,
      images: {
        create: {
          imageId: images.lamb.id,
          isMain: true,
        },
      },
    },
  });

  try {
    await page.goto(`/artworks/${artwork.id}`);

    await page.getByRole('button', { name: 'le volet gauche' }).click();

    const viewer = page.getByRole('dialog');
    const image = viewer.getByRole('img', { name: images.lamb.alt });

    await expectDetailInView(
      { viewer, caption: viewer.getByText('Détail : le volet gauche'), image },
      region,
    );

    await expect(async () => {
      expect((await image.boundingBox())!.x).toBeLessThanOrEqual(
        (await viewer.boundingBox())!.x + ROUNDING,
      );
    }).toPass({ timeout: 5000 });
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
  }
});
