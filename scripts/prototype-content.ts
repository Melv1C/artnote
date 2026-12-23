/**
 * PROTOTYPE, throwaway: fills this worktree's local database with the notices ArtNote publishes, so
 * the design variants are judged on real content. Reads public pages only; writes locally only.
 * Run: `vpx scripts/prototype-content.ts`. Undo: `vp run db:reset`.
 */
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createContext, runInContext } from 'node:vm';

import { createPrismaClient } from '@/lib/db/client';
import type { PublicArtworkDetail } from '@/schemas/artwork/artwork';
import { assertLocalDatabase } from '~/scripts/assert-local-db';

import { seedUsers } from '~/prisma/seed-data/users';

const SITE = 'https://artnote.melvyn.be';
const prisma = createPrismaClient(assertLocalDatabase(process.env.PRISMA_DATABASE_URL));
const audit = { createdById: seedUsers.admin.id, updatedById: seedUsers.admin.id };

const page = async (url: string) => (await fetch(url)).text();

function noticeIn(html: string) {
  const document = { currentScript: { remove() {} }, querySelectorAll: () => [] };
  const context = createContext({ document }) as Record<string, unknown>;
  context.self = context;

  for (const [, code] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!code.includes('$_TSR') && !code.includes('$R[')) continue;
    try {
      runInContext(code, context, { timeout: 1000 });
    } catch (error) {
      console.warn('  skipped a script:', String(error).slice(0, 120));
    }
  }

  const { router } = (context.$_TSR ?? {}) as { router?: { matches: { l?: unknown }[] } };

  return router?.matches.map(match => match.l).find(
    (data): data is PublicArtworkDetail => typeof data === 'object' && data !== null && 'notice' in data,
  );
}

/** Production stores no image size: read it once from the file, turned as its EXIF says. */
async function sizeOf(url: string) {
  const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
  const file = join(tmpdir(), `artnote-prototype-${basename(new URL(url).pathname)}`);
  writeFileSync(file, bytes);
  const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]).toString();
  rmSync(file);
  const size = ['Width', 'Height'].map(
    side => Number(out.match(new RegExp(`pixel${side}: (\\d+)`))?.[1]) || null,
  );
  const head = bytes.subarray(0, 65_536).toString('hex');
  const turned = /0112000300000001000[5-8]|1201030001000000 ?0[5-8]00/.test(head);
  const [width, height] = turned ? size.reverse() : size;

  return { width, height };
}

const date = (value: unknown) => (value ? new Date(Number(value)) : null);

const urls = [...(await page(`${SITE}/sitemap.xml`)).matchAll(/<loc>([^<]*\/artworks\/[^<]*)/g)].map(m => m[1]);

for (const url of urls) {
  const found = noticeIn(await page(url));
  if (!found) {
    console.warn('no data in', url);
    continue;
  }
  const { place, artists, images, terms, writer: _writer, ...a } = found;
  if (place) {
    const { id, name, type, address, city, country, latitude, longitude, website } = place;
    const fields = { name, type, address, city, country, latitude, longitude, website };
    await prisma.place.upsert({ where: { id }, update: fields, create: { id, ...fields, ...audit } });
  }
  const artwork = {
    title: a.title, creationYear: a.creationYear, medium: a.medium, dimensions: a.dimensions,
    notice: a.notice, sources: a.sources, status: 'PUBLISHED', publishedAt: date(a.publishedAt),
    placeId: place?.id ?? null, writerId: seedUsers.admin.id,
  };
  await prisma.artwork.upsert({ where: { id: a.id }, update: artwork, create: { id: a.id, ...artwork } });
  for (const { artist } of artists) {
    const { id, firstName, lastName, birthDate, deathDate, biography } = artist;
    const fields = { firstName, lastName, birthDate, deathDate, biography };
    await prisma.artist.upsert({ where: { id }, update: fields, create: { id, ...fields, ...audit } });
    await prisma.artworkArtist.upsert({
      where: { artworkId_artistId: { artworkId: a.id, artistId: id } }, update: {}, create: { artworkId: a.id, artistId: id },
    });
  }
  for (const { id, label, definition } of terms ?? []) {
    await prisma.term.upsert({ where: { id }, update: { label, definition }, create: { id, label, definition, ...audit } });
    await prisma.artworkTerm.upsert({
      where: { artworkId_termId: { artworkId: a.id, termId: id } }, update: {}, create: { artworkId: a.id, termId: id },
    });
  }
  for (const [sortOrder, { image, isMain, legend, source }] of images.entries()) {
    const { id, url: src, alt } = image;
    const { width, height } = image.width ? image : await sizeOf(src);
    image.width = width;
    image.height = height;
    const fields = { url: src, alt, width, height };
    await prisma.image.upsert({ where: { id }, update: fields, create: { id, ...fields } });
    await prisma.artworkImage.upsert({
      where: { artworkId_imageId: { artworkId: a.id, imageId: id } },
      update: { sortOrder, isMain, legend, source }, create: { artworkId: a.id, imageId: id, sortOrder, isMain, legend, source },
    });
  }
  const footnotes = (a.notice?.match(/footnote-ref/g) ?? []).length;
  console.log(JSON.stringify([a.title, artists.map(({ artist }) => artist.lastName).join('/'), a.creationYear, a.medium, a.dimensions, place?.name, place?.city, `${images.length} img`, images.map(i => `${i.image.width}x${i.image.height}`).join(' '), `${a.notice?.length} chars`, `${footnotes} notes`, `${terms?.length} terms`]));
}

// The seed's own notices are not in production.
await prisma.artwork.updateMany({
  where: { id: { startsWith: 'seed-artwork' } },
  data: { status: 'DRAFT', publishedAt: null },
});

await prisma.$disconnect();
