import { createServerFn } from '@tanstack/react-start';
import { setResponseStatus } from '@tanstack/react-start/server';

import { prisma } from '@/lib/db/prisma';
import { env } from '@/lib/env/env';
import { acceptsSubscription } from '@/lib/request/limits';
import { TOO_MANY_REQUESTS } from '@/lib/request/rate-limiter';
import { PushEndpointSchema, PushSubscriptionSchema } from '@/schemas/push-subscription';

/**
 * The VAPID public key a browser subscribes with, or null where push is off: the notices list
 * then shows no button. Public: the key is meant for browsers.
 */
export const getPushPublicKey = createServerFn({ method: 'GET' }).handler(
  () => env.push?.publicKey ?? null,
);

/**
 * Subscribe a device; subscribing it again keeps one row. Public: needs no account, so one address
 * makes at most 10 subscriptions an hour.
 */
export const subscribeToNotices = createServerFn({ method: 'POST' })
  .validator(PushSubscriptionSchema)
  .handler(async ({ data: { endpoint, keys } }) => {
    if (!acceptsSubscription()) {
      setResponseStatus(429);

      throw new Error(TOO_MANY_REQUESTS);
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, p256dh: keys.p256dh, auth: keys.auth },
      update: { p256dh: keys.p256dh, auth: keys.auth },
    });
  });

/** Unsubscribe a device. Public: only the device knows its endpoint. */
export const unsubscribeFromNotices = createServerFn({ method: 'POST' })
  .validator(PushEndpointSchema)
  .handler(async ({ data: { endpoint } }) => {
    await prisma.pushSubscription.deleteMany({ where: { endpoint } });
  });
