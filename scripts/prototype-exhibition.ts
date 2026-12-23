/**
 * PROTOTYPE, throwaway: one exhibition in this worktree's local database, with texts between the
 * paintings: a short one, a long one with a heading, two in a row. Needs `prototype-content.ts` first.
 * Run: `vpx scripts/prototype-exhibition.ts`. Undo: `vp run db:reset`.
 */
import { createPrismaClient } from '@/lib/db/client';
import { assertLocalDatabase } from '~/scripts/assert-local-db';

import { seedUsers } from '~/prisma/seed-data/users';

const prisma = createPrismaClient(assertLocalDatabase(process.env.PRISMA_DATABASE_URL));

const works = await prisma.artwork.findMany({
  where: { status: 'PUBLISHED' },
  include: { images: { orderBy: { sortOrder: 'asc' } }, artists: true },
});

const painting = (start: string) => {
  const work = works.find(({ title }) => title.replaceAll("'", '’').startsWith(start));
  if (!work) throw new Error(`No notice starts with ${start}`);
  const paragraphs = work.notice?.replace(/<ol class="footnotes[\s\S]*$/, '').match(/<p[\s\S]*?<\/p>/g) ?? [];

  return {
    title: work.title, placeId: work.placeId, imageId: work.images[0]?.imageId,
    legend: work.images[0]?.legend, source: work.images[0]?.source,
    text: paragraphs.slice(0, 2).join('').replaceAll(/<sup[\s\S]*?<\/sup>/g, ''),
    artists: { create: work.artists.map(({ artistId }) => ({ artistId })) },
  };
};

const text = (html: string) => ({ text: html });

const items = [
  painting('Marie Madeleine'),
  text('<p>Une femme seule, le regard levé. Le tableau suivant place aussi une femme au centre, mais elle n’est plus seule.</p>'),
  painting('Loth'),
  painting('Vénus'),
  text('<h2>Quitter la figure</h2><p>Jusqu’ici, tout se jouait entre des personnages. Dans les deux tableaux qui suivent, ce sont les fleurs, les fruits et les animaux qui occupent la toile.</p><p>Prenez le temps d’en faire l’inventaire. Dans <em>Nature morte au bouquet de fleurs et prunes</em>, cherchez les insectes : ils sont plus nombreux qu’on ne le croit au premier regard.</p><p>Dans <em>Le Paradis terrestre</em>, partez du bord de l’eau et remontez vers les arbres. Les oiseaux y tiennent autant de place que les figures, qu’il faut chercher au second plan.</p><p>Ces deux tableaux demandent de s’approcher, puis de reculer. C’est aussi une façon de visiter une exposition : on revient souvent sur ses pas.</p><p>Ce panneau est volontairement long. Il montre ce qui se passe quand un texte ne tient pas sur le mur.</p>'),
  painting('Nature morte'),
  painting('Le Paradis'),
  text('<p>Changement de siècle, et de lumière.</p>'),
  painting('L’Atelier'),
  painting('Cabaret'),
];

const id = 'prototype-exhibition';
await prisma.exhibition.deleteMany({ where: { id } });
await prisma.exhibition.create({
  data: {
    id, title: 'Regarder de près', status: 'PUBLISHED', publishedAt: new Date(), writerId: seedUsers.admin.id,
    startText: '<p>Sept tableaux de musées belges, et quelques textes pour passer de l’un à l’autre.</p><p>Exposition d’essai : les textes entre les tableaux ne servent qu’à juger la mise en page.</p>',
    endText: '<h2>Avant de partir</h2><p>Tous ces tableaux sont visibles en Belgique. Leur notice complète est sur ArtNote.</p>',
    bibliography: '<p>Exemple de référence, <em>Titre de l’ouvrage</em>, Bruxelles, 2026.</p>',
    items: { create: items.map((item, sortOrder) => ({ id: `prototype-item-${sortOrder}`, sortOrder, ...item })) },
  },
});
console.log(items.length, 'items');
await prisma.$disconnect();
