import { createServerFn } from '@tanstack/react-start';

import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { prisma } from '@/lib/db/prisma';
import { MillisecondsSchema, PublishedSinceSchema } from '@/schemas/new-notices';

/** The notices published after a moment: the candidates to be new to a reader. */
export const fetchNoticesPublishedSince = createServerFn({ method: 'GET' })
  .validator(MillisecondsSchema)
  .handler(async ({ data: since }) =>
    PublishedSinceSchema.array().parse(
      await prisma.artwork.findMany({
        where: { ...publishedWhere, publishedAt: { gt: new Date(since) } },
        select: { id: true, publishedAt: true },
        orderBy: { publishedAt: 'desc' },
        take: 100,
      }),
    ),
  );
