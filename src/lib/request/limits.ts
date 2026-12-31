import '@tanstack/react-start/server-only';
import { getRequestHeader } from '@tanstack/react-start/server';

import { env } from '@/lib/env/env';

import { clientIpFrom, networkOf } from './client-ip';
import { createRateLimiter } from './rate-limiter';

const HOUR_MS = 60 * 60 * 1000;

const requests = createRateLimiter({ max: 100, windowMs: 10 * 1000 });
const subscriptions = createRateLimiter({ max: 10, windowMs: HOUR_MS });
const accounts = createRateLimiter({ max: 10, windowMs: HOUR_MS });
const emails = createRateLimiter({ max: 10, windowMs: HOUR_MS });

/** The address of the client whose request is being handled, or null without `CLIENT_IP_HEADER`. */
export const requestClientIp = () =>
  env.CLIENT_IP_HEADER ? clientIpFrom(getRequestHeader(env.CLIENT_IP_HEADER)) : null;

function acceptsClient(limiter: typeof requests) {
  const clientIp = requestClientIp();

  return !clientIp || limiter.accepts(networkOf(clientIp));
}

/** Count the current request, and tell whether its client may still send it. */
export const acceptsRequest = () => acceptsClient(requests);

/** Count a subscription to notifications, and tell whether its client may still make it. */
export const acceptsSubscription = () => acceptsClient(subscriptions);

/** Count a sign-up, and tell whether its client may still create an account. */
export const acceptsAccount = () => acceptsClient(accounts);

/** Count an email the current request causes, and tell whether its client may still cause it. */
export const acceptsEmail = () => acceptsClient(emails);
