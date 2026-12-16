import { z } from '@/lib/zod';

const EndpointSchema = z.url({ protocol: /^https$/u }).max(999);

const PUSH_SERVICE_HOSTS = [
  'fcm.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

function isPushServiceHost(endpoint: string) {
  const hostname = URL.parse(endpoint)?.hostname ?? '';

  return PUSH_SERVICE_HOSTS.some(host => hostname === host || hostname.endsWith(`.${host}`));
}

/** A device's subscription, as `PushSubscription.toJSON()` gives it; its keys are base64url. */
export const PushSubscriptionSchema = z.object({
  // WARNING: any other host would let a client make the server send requests where it names
  endpoint: EndpointSchema.refine(isPushServiceHost, 'Service de notification inconnu'),
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{87}$/u),
    auth: z.string().regex(/^[\w-]{22}$/u),
  }),
});

export const PushEndpointSchema = z.object({ endpoint: EndpointSchema });
