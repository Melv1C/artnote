import '@tanstack/react-start/server-only';
import { sendNotification, WebPushError } from 'web-push';

import {
  isGoneSubscription,
  noticeNotification,
} from '@/features/notifications/lib/notice-notification';
import { prisma } from '@/lib/db/prisma';
import { env } from '@/lib/env/env';

/**
 * Notify every subscribed device that a notice was published. Deletes the
 * subscriptions their push service reports gone; logs every other failure and never throws, so a
 * publication never fails on it. Does nothing where push is off.
 */
export async function notifySubscribers(artworkId: string) {
  const { push } = env;

  if (!push) {
    return;
  }

  try {
    const notice = await prisma.artwork.findUniqueOrThrow({
      where: { id: artworkId },
      select: {
        id: true,
        title: true,
        artists: {
          select: { artist: { select: { firstName: true, lastName: true } } },
          orderBy: { artist: { lastName: 'asc' } },
        },
        images: {
          select: { isMain: true, image: { select: { url: true } } },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    const payload = JSON.stringify(noticeNotification(notice));

    const subscriptions = await prisma.pushSubscription.findMany();

    await Promise.all(
      subscriptions.map(async ({ endpoint, p256dh, auth }) => {
        try {
          await sendNotification({ endpoint, keys: { p256dh, auth } }, payload, {
            vapidDetails: push,
            timeout: 10_000,
          });
        } catch (error) {
          if (error instanceof WebPushError && isGoneSubscription(error.statusCode)) {
            await prisma.pushSubscription.deleteMany({ where: { endpoint } });
          } else {
            console.error('Sending a notification failed:', error);
          }
        }
      }),
    );
  } catch (error) {
    console.error('Notifying subscribers failed:', error);
  }
}
