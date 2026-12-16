import '@tanstack/react-start/server-only';
import { createHash } from 'node:crypto';

import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import {
  VIEW_DEDUPLICATION_WINDOW_MS,
  viewRecordsExpireBefore,
} from '@/features/artworks/lib/view-count';
import { prisma } from '@/lib/db/prisma';
import { env } from '@/lib/env/env';

const hashIp = (ip: string) =>
  createHash('sha256').update(`${env.BETTER_AUTH_SECRET}:${ip}`).digest('hex');

/**
 * Count a public view of a notice in `Artwork.viewCount`, at most once per client IP in
 * `VIEW_DEDUPLICATION_WINDOW_MS`. Requests without a client IP (the local dev server) are not
 * counted. Never throws: a failed count must not break the page.
 */
export async function recordView({
  artworkId,
  clientIp,
}: {
  artworkId: string;
  clientIp: string | null;
}) {
  if (!clientIp) {
    return;
  }

  try {
    const ipHash = hashIp(clientIp);

    const recentView = await prisma.viewRecord.findFirst({
      where: {
        artworkId,
        ipAddress: ipHash,
        createdAt: { gte: new Date(Date.now() - VIEW_DEDUPLICATION_WINDOW_MS) },
      },
      select: { id: true },
    });

    if (recentView) {
      return;
    }

    await prisma.$transaction(async tx => {
      const artwork = await tx.artwork.findFirst({
        where: { id: artworkId, ...publishedWhere },
        select: { updatedAt: true },
      });

      if (!artwork) {
        return;
      }

      // WARNING: a view is not an edit: keep the modified date that `@updatedAt` would move
      const { count } = await tx.artwork.updateMany({
        where: { id: artworkId, updatedAt: artwork.updatedAt },
        data: {
          viewCount: { increment: 1 },
          lastViewedAt: new Date(),
          updatedAt: artwork.updatedAt,
        },
      });

      if (count) {
        await tx.viewRecord.create({ data: { artworkId, ipAddress: ipHash } });
      }
    });
  } catch (error) {
    console.error('Recording artwork view failed:', error);
  }
}

/** Delete the deduplication records that can no longer affect a count. Run by the nightly cron. */
export async function pruneViewRecords() {
  const { count } = await prisma.viewRecord.deleteMany({
    where: { createdAt: { lt: viewRecordsExpireBefore(new Date()) } },
  });

  return count;
}
