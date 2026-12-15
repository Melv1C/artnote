import { requireAuth } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { SeenNoticesSchema } from '@/schemas/new-notices';
import { createServerFn } from '@tanstack/react-start';
import { mergeSeenNotices } from '../lib/new-notices';

/**
 * Merge what this browser has seen into the signed-in account and return the result. An account
 * that never visited starts now, so nothing is new to it.
 */
export const syncSeenNotices = createServerFn({ method: 'POST' })
  .middleware([requireAuth])
  .validator(SeenNoticesSchema)
  .handler(async ({ data, context: { user } }) => {
    const now = Date.now();
    const account = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        noticesSeenAt: true,
        noticeOpenings: { select: { artworkId: true, openedAt: true } },
      },
    });
    const merged = mergeSeenNotices(
      {
        seenAt: account.noticesSeenAt?.getTime() ?? now,
        opened: Object.fromEntries(
          account.noticeOpenings.map(({ artworkId, openedAt }) => [artworkId, openedAt.getTime()]),
        ),
      },
      // The browser's clock may run ahead
      {
        seenAt: Math.min(data.seenAt, now),
        opened: Object.fromEntries(
          Object.entries(data.opened).map(([id, at]) => [id, Math.min(at, now)]),
        ),
      },
    );
    // Drop notices deleted since they were opened
    const notices = await prisma.artwork.findMany({
      where: { id: { in: Object.keys(merged.opened) } },
      select: { id: true },
    });
    const opened = Object.fromEntries(notices.map(({ id }) => [id, merged.opened[id]]));

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { noticesSeenAt: new Date(merged.seenAt) },
      }),
      prisma.noticeOpening.deleteMany({ where: { userId: user.id } }),
      prisma.noticeOpening.createMany({
        data: Object.entries(opened).map(([artworkId, at]) => ({
          userId: user.id,
          artworkId,
          openedAt: new Date(at),
        })),
        skipDuplicates: true,
      }),
    ]);
    return SeenNoticesSchema.parse({ seenAt: merged.seenAt, opened });
  });
