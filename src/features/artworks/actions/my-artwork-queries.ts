import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { ownedBy } from '@/features/artworks/lib/artwork-status';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { ArtworkSchema } from '@/schemas/artwork/artwork';
import { IdSchema } from '@/schemas/common';
import type { ArtworkStatus } from '@/schemas/enums';

import { artworkInclude } from './artwork-query-shapes';

/** Notices written by the current user, for the dashboard list. */
export const fetchMyArtworks = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async ({ context: { user } }) =>
    ArtworkSchema.array().parse(
      await prisma.artwork.findMany({
        where: ownedBy(user.id),
        include: artworkInclude,
        orderBy: { updatedAt: 'desc' },
      }),
    ),
  );

/** One of the current user's notices, for the editor. Other writers' notices are not found. */
export const fetchMyArtworkForEdit = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .validator(IdSchema)
  .handler(async ({ data: artworkId, context: { user } }) => {
    const artwork = await prisma.artwork.findFirst({
      where: ownedBy(user.id, artworkId),
      include: artworkInclude,
    });

    if (!artwork) {
      throw notFound();
    }

    return ArtworkSchema.parse(artwork);
  });

/** The current user's notices by status, and their total public views. */
export const fetchMyArtworkStats = createServerFn({ method: 'GET' })
  .middleware([dashboardAccessMiddleware])
  .handler(async ({ context: { user } }) => {
    const [byStatus, { _sum }] = await Promise.all([
      prisma.artwork.groupBy({ by: ['status'], where: ownedBy(user.id), _count: true }),
      prisma.artwork.aggregate({ where: ownedBy(user.id), _sum: { viewCount: true } }),
    ]);

    const count = (status: ArtworkStatus) =>
      byStatus.find(group => group.status === status)?._count ?? 0;

    return {
      total: byStatus.reduce((sum, group) => sum + group._count, 0),
      published: count('PUBLISHED'),
      drafts: count('DRAFT'),
      views: _sum.viewCount ?? 0,
    };
  });
