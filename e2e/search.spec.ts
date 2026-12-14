import { expect, notices, places, test } from './fixtures';

// French readers search without accents: "denombrement" finds "Dénombrement", and the other way round

test('a reader finds notices by their title, place or city without typing accents', async ({
  page,
}) => {
  await page.goto('/artworks');
  const search = page.getByRole('searchbox', { name: 'Rechercher une notice' });

  const heading = (title: string) => page.getByRole('heading', { name: title });
  await expect(heading(notices.icarus.title)).toBeVisible();

  // The whole list shows until the search applies: wait for the other notices to go first
  await search.fill('denombrement');
  await expect(heading(notices.icarus.title)).toHaveCount(0);
  await expect(heading(notices.census.title)).toBeVisible();

  await search.fill('CATHEDRALE');
  await expect(heading(notices.census.title)).toHaveCount(0);
  await expect(heading(notices.lamb.title)).toBeVisible();

  await search.fill('pàysage');
  await expect(heading(notices.lamb.title)).toHaveCount(0);
  await expect(heading(notices.icarus.title)).toBeVisible();

  await search.fill('gand');
  await expect(heading(notices.icarus.title)).toHaveCount(0);
  await expect(heading(notices.lamb.title)).toBeVisible();
});

test('a writer searches the dashboard lists without typing accents', async ({ page, signIn }) => {
  await signIn('admin');
  const lists = [
    {
      path: '/dashboard/artworks',
      box: 'Rechercher par titre',
      text: 'bethleem',
      found: notices.census.title,
      // Not icarus: duplicating.spec.ts adds a copy whose title contains it
      other: notices.lamb.title,
    },
    {
      path: '/dashboard/artists',
      box: 'Rechercher un artiste',
      text: 'rene',
      found: 'René Magritte',
      other: 'Jan van Eyck',
    },
    {
      path: '/dashboard/places',
      box: 'Rechercher un lieu',
      text: 'musee groeninge',
      found: places.groeninge.name,
      other: places.saintBavo.name,
    },
  ];
  for (const { path, box, text, found, other } of lists) {
    await page.goto(path);
    await expect(page.getByRole('row').filter({ hasText: other })).toBeVisible();
    await page.getByRole('textbox', { name: box }).fill(text);
    await expect(page.getByRole('row').filter({ hasText: other })).toHaveCount(0);
    await expect(page.getByRole('row').filter({ hasText: found })).toBeVisible();
  }
});

// Notices and biographies are stored as HTML: the search matches only the text a reader sees

test('the search ignores the markup of notices and biographies', async ({ page, signIn }) => {
  await page.goto('/artworks');
  const search = page.getByRole('searchbox', { name: 'Rechercher une notice' });
  // A word of the notice's text still matches
  await search.fill('laboureur');
  await expect(page.getByRole('heading', { name: notices.census.title })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: notices.icarus.title })).toBeVisible();

  await search.fill('<p>');
  await expect(page.getByText('Aucune notice ne correspond')).toBeVisible();

  await signIn('admin');
  await page.goto('/dashboard/artists');
  await page.getByRole('textbox', { name: 'Rechercher un artiste' }).fill('<p>');
  await expect(page.getByText('Aucun artiste trouvé.')).toBeVisible();
});

test('the search reads a paragraph break as a space', async ({ page, db }) => {
  const { icarus } = notices;
  await db.artwork.update({
    where: { id: icarus.id },
    data: { notice: '<p>Icare tombe à la fin.</p><p>Début du labour.</p>' },
  });
  try {
    await page.goto('/artworks');
    const search = page.getByRole('searchbox', { name: 'Rechercher une notice' });
    await search.fill('fin. Début');
    await expect(page.getByRole('heading', { name: notices.lamb.title })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: icarus.title })).toBeVisible();

    await search.fill('fin.Début');
    await expect(page.getByText('Aucune notice ne correspond')).toBeVisible();
  } finally {
    await db.artwork.update({ where: { id: icarus.id }, data: { notice: icarus.notice } });
  }
});

test('the search reads HTML entities as their characters', async ({ page, db }) => {
  const { icarus } = notices;
  await db.artwork.update({
    where: { id: icarus.id },
    data: { notice: '<p>Pieter&amp;Jan&nbsp;Steen</p>' },
  });
  try {
    await page.goto('/artworks');
    const search = page.getByRole('searchbox', { name: 'Rechercher une notice' });
    await search.fill('Pieter&Jan Steen');
    await expect(page.getByRole('heading', { name: notices.lamb.title })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: icarus.title })).toBeVisible();

    for (const text of ['amp', 'nbsp']) {
      await search.fill(text);
      await expect(page.getByText('Aucune notice ne correspond')).toBeVisible();
    }
  } finally {
    await db.artwork.update({ where: { id: icarus.id }, data: { notice: icarus.notice } });
  }
});

// Each word of a search may match a different place: a first and a last name, an artist and a title

test('a reader finds a notice when the words sit in different fields', async ({ page }) => {
  await page.goto('/artworks');
  const search = page.getByRole('searchbox', { name: 'Rechercher une notice' });
  const heading = (title: string) => page.getByRole('heading', { name: title });

  await search.fill('Jan van Eyck');
  await expect(heading(notices.icarus.title)).toHaveCount(0);
  await expect(heading(notices.lamb.title)).toBeVisible();

  await search.fill('Bruegel Icare');
  await expect(heading(notices.lamb.title)).toHaveCount(0);
  await expect(heading(notices.icarus.title)).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('1 notice');
});

test('a writer finds dashboard rows by words in any order', async ({ page, signIn }) => {
  await signIn('admin');
  const lists = [
    {
      path: '/dashboard/artists',
      box: 'Rechercher un artiste',
      text: 'Jan van Eyck',
      found: 'Jan van Eyck',
      other: 'René Magritte',
    },
    {
      path: '/dashboard/places',
      box: 'Rechercher un lieu',
      text: 'groeninge musee',
      found: places.groeninge.name,
      other: places.saintBavo.name,
    },
    {
      path: '/dashboard/terms',
      box: 'Rechercher un terme',
      text: 'transparente couche',
      found: 'glacis',
      other: 'sfumato',
    },
    {
      path: '/dashboard/artworks',
      box: 'Rechercher par titre',
      // A keyboard apostrophe finds the title's typographic one
      text: "agneau l'adoration",
      found: notices.lamb.title,
      other: notices.census.title,
    },
    {
      path: '/dashboard/users',
      box: 'Rechercher par nom',
      text: 'artnote redactrice',
      found: 'Rédactrice ArtNote',
      other: 'Lecteur ArtNote',
    },
  ];
  for (const { path, box, text, found, other } of lists) {
    await page.goto(path);
    await expect(page.getByRole('row').filter({ hasText: other })).toBeVisible();
    await page.getByRole('textbox', { name: box }).fill(text);
    await expect(page.getByRole('row').filter({ hasText: other })).toHaveCount(0);
    await expect(page.getByRole('row').filter({ hasText: found })).toBeVisible();
  }
});
