import { defineHandler } from 'nitro';
import { proxyRequest } from 'nitro/h3';

import { env } from '@/lib/env/env';
import { clientIpFrom, networkOf } from '@/lib/request/client-ip';
import { createRateLimiter, TOO_MANY_REQUESTS } from '@/lib/request/rate-limiter';

const TIMEOUT_MS = 10_000;

const TARGETS = new Map([
  ['/stats/script.js', 'https://cloud.umami.is/script.js'],
  ['/stats/api/send', 'https://gateway.umami.is/api/send'],
]);

const calls = createRateLimiter({ max: 100, windowMs: 10 * 1000 });

/** Serve Umami's script and collect endpoint under `/stats/`, up to a number of calls per client. */
// oxlint-disable-next-line import/no-default-export
export default defineHandler(async event => {
  const clientIp =
    env.CLIENT_IP_HEADER && clientIpFrom(event.req.headers.get(env.CLIENT_IP_HEADER));

  if (clientIp && !calls.accepts(networkOf(clientIp))) {
    return new Response(TOO_MANY_REQUESTS, { status: 429 });
  }

  const target = TARGETS.get(event.url.pathname);

  if (!target) {
    return new Response(null, { status: 404 });
  }

  return proxyRequest(event, target, { timeout: TIMEOUT_MS });
});
