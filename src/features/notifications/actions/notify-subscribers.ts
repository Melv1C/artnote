import '@tanstack/react-start/server-only';
import { sendNotification, WebPushError } from 'web-push';

import {
  exhibitionNotification,
  isGoneSubscription,
  noticeNotification,
} from '@/features/notifications/lib/notice-notification';
import { prisma } from '@/lib/db/prisma';
import { env } from '@/lib/env/env';

const loadNotification = {
  notice: async (id: string) =>
    noticeNotification(
      await prisma.artwork.findUniqueOrThrow({
        where: { id },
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
      }),
    ),
  exhibition: async (id: string) =>
    exhibitionNotification(
      await prisma.exhibition.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          title: true,
          cover: { select: { url: true } },
          items: {
            where: { imageId: { not: null } },
            orderBy: { sortOrder: 'asc' },
            take: 1,
            select: { image: { select: { url: true } } },
          },
        },
      }),
    ),
};

/**
 * Notify every subscribed device that a notice or an exhibition was published. Deletes the
 * subscriptions their push service reports gone; logs every other failure and never throws, so a
 * publication never fails on it. Does nothing where push is off.
 */
export async function notifySubscribers(kind: keyof typeof loadNotification, id: string) {
  const { push } = env;

  if (!push) {
    return;
  }

  try {
    const payload = JSON.stringify(await loadNotification[kind](id));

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
