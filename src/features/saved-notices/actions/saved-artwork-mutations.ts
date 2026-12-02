import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { requireAuth } from '@/lib/auth-functions';
import { prisma } from '@/lib/prisma';
import { IdSchema } from '@/schemas/common';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

/** Save a published notice for the signed-in account. Saving it again changes nothing. */
export const saveArtwork = createServerFn({ method: 'POST' })
  .middleware([requireAuth])
  .validator(IdSchema)
  .handler(async ({ data: artworkId, context: { user } }) => {
    const artwork = await prisma.artwork.findFirst({
      where: { id: artworkId, ...publishedWhere },
      select: { id: true },
    });
    if (!artwork) throw notFound();
    const userId_artworkId = { userId: user.id, artworkId };
    await prisma.savedArtwork.upsert({
      where: { userId_artworkId },
      create: userId_artworkId,
      update: {},
    });
  });

/** Remove a notice from the signed-in account's saved notices. A notice not saved is no error. */
export const unsaveArtwork = createServerFn({ method: 'POST' })
  .middleware([requireAuth])
  .validator(IdSchema)
  .handler(async ({ data: artworkId, context: { user } }) => {
    await prisma.savedArtwork.deleteMany({ where: { userId: user.id, artworkId } });
  });
