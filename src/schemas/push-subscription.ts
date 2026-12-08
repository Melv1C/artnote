import { z } from '@/lib/zod';

/** Where a push service receives this device's notifications. */
const EndpointSchema = z.url({ protocol: /^https$/ }).max(999);

/** A device's subscription, as `PushSubscription.toJSON()` gives it; its keys are base64url. */
export const PushSubscriptionSchema = z.object({
  endpoint: EndpointSchema,
  keys: z.object({
    // A P-256 public key: 65 bytes
    p256dh: z.string().regex(/^[\w-]{87}$/),
    // A 16-byte secret
    auth: z.string().regex(/^[\w-]{22}$/),
  }),
});

export const PushEndpointSchema = z.object({ endpoint: EndpointSchema });
