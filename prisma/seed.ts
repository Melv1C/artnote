import { hashPassword } from 'better-auth/crypto';
import { assertLocalDatabase } from '../scripts/assert-local-db';
import { termIdsIn } from '../src/features/terms/lib/term-ids';
import { createPrismaClient } from '../src/lib/db/client';
import { seedImages, seedNotices } from './seed-data/notices';
import { seedTerms } from './seed-data/terms';
import { seedArtists } from './seed-data/artists';
import { seedPlaces } from './seed-data/places';
import { SEED_PASSWORD, seedUsers } from './seed-data/users';

const prisma = createPrismaClient(assertLocalDatabase(process.env.PRISMA_DATABASE_URL));

async function seedAccounts() {
  const password = await hashPassword(SEED_PASSWORD);

  const now = new Date();

  for (const user of Object.values(seedUsers)) {
    const { id: _id, email: _email, ...fields } = user;

    await prisma.user.upsert({
      where: { email: user.email },
      update: { banned: false, banReason: null, banExpires: null, ...fields },
      create: { ...user, emailVerified: true, createdAt: now, updatedAt: now },
    });

    await prisma.account.upsert({
      where: { id: `${user.id}-credential` },
      update: { password },
      create: {
        id: `${user.id}-credential`,
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password,
        createdAt: now,
        updatedAt: now,
      },
    });
  }
}

async function seedCatalogue(adminId: string) {
  const audit = { createdById: adminId, updatedById: adminId };

  for (const place of Object.values(seedPlaces)) {
    await prisma.place.upsert({
      where: { id: place.id },
      update: place,
      create: { ...place, ...audit },
    });
  }

  for (const artist of Object.values(seedArtists)) {
    await prisma.artist.upsert({
      where: { id: artist.id },
      update: artist,
      create: { ...artist, ...audit },
    });
  }

  for (const term of Object.values(seedTerms)) {
    await prisma.term.upsert({
      where: { id: term.id },
      update: term,
      create: { ...term, ...audit },
    });
  }

  await seedArtworks(adminId);
}

async function seedArtworks(adminId: string) {
  for (const { artistId, ...artwork } of Object.values(seedNotices)) {
    await prisma.artwork.upsert({
      where: { id: artwork.id },
      update: artwork,
      create: { ...artwork, writerId: adminId },
    });

    await prisma.artworkArtist.upsert({
      where: { artworkId_artistId: { artworkId: artwork.id, artistId } },
      update: {},
      create: { artworkId: artwork.id, artistId },
    });

    for (const termId of termIdsIn(artwork.notice)) {
      await prisma.artworkTerm.upsert({
        where: { artworkId_termId: { artworkId: artwork.id, termId } },
        update: {},
        create: { artworkId: artwork.id, termId },
      });
    }
  }

  for (const { artworkId, source, ...image } of Object.values(seedImages)) {
    await prisma.image.upsert({ where: { id: image.id }, update: image, create: image });

    await prisma.artworkImage.upsert({
      where: { artworkId_imageId: { artworkId, imageId: image.id } },
      update: { source },
      create: { artworkId, imageId: image.id, isMain: true, source },
    });
  }
}

async function main() {
  await seedAccounts();

  await seedCatalogue(seedUsers.admin.id);

  console.log('Seeded local database. Sign in with:');

  for (const user of Object.values(seedUsers)) {
    console.log(
      `  ${user.role.padEnd(5)}  ${user.email} / ${SEED_PASSWORD}${'banned' in user ? ' (banned)' : ''}`,
    );
  }
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
