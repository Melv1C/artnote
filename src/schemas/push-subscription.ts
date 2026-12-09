import { z } from '@/lib/zod';

/** Where a push service receives this device's notifications. */
const EndpointSchema = z.url({ protocol: /^https$/ }).max(999);

// FCM (Chrome), Mozilla (Firefox), Apple (Safari) and the Windows push service (Edge)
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
  // Any other host would fill the table and make the server send requests where it names
  endpoint: EndpointSchema.refine(isPushServiceHost, 'Service de notification inconnu'),
  keys: z.object({
    // A P-256 public key: 65 bytes
    p256dh: z.string().regex(/^[\w-]{87}$/),
    // A 16-byte secret
    auth: z.string().regex(/^[\w-]{22}$/),
  }),
});

export const PushEndpointSchema = z.object({ endpoint: EndpointSchema });
