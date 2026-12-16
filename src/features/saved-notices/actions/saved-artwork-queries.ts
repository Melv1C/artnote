import { createServerFn } from '@tanstack/react-start';

import { publicArtworkInclude } from '@/features/artworks/actions/artwork-query-shapes';
import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { requireAuth } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { PublicArtworkSchema } from '@/schemas/artwork/artwork';
import { IdSchema } from '@/schemas/common';

export const fetchIsArtworkSaved = createServerFn({ method: 'GET' })
  .middleware([requireAuth])
  .validator(IdSchema)
  .handler(
    async ({ data: artworkId, context: { user } }) =>
      (await prisma.savedArtwork.count({ where: { userId: user.id, artworkId } })) > 0,
  );

/** The signed-in account's saved notices that are published, newest saved first. */
export const fetchSavedArtworks = createServerFn({ method: 'GET' })
  .middleware([requireAuth])
  .handler(async ({ context: { user } }) => {
    const saved = await prisma.savedArtwork.findMany({
      where: { userId: user.id, artwork: publishedWhere },
      include: { artwork: { include: publicArtworkInclude } },
      orderBy: { createdAt: 'desc' },
    });

    return PublicArtworkSchema.array().parse(saved.map(({ artwork }) => artwork));
  });
