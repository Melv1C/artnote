import { requireAuth } from '@/lib/auth-functions';
import { prisma } from '@/lib/prisma';
import { IdSchema } from '@/schemas/common';
import { createServerFn } from '@tanstack/react-start';

/** Whether the signed-in account saved this notice. */
export const fetchIsArtworkSaved = createServerFn({ method: 'GET' })
  .middleware([requireAuth])
  .validator(IdSchema)
  .handler(
    async ({ data: artworkId, context: { user } }) =>
      (await prisma.savedArtwork.count({ where: { userId: user.id, artworkId } })) > 0,
  );
