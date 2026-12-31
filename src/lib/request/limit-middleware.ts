import { defineMiddleware, HTTPError } from 'nitro';

import { env } from '@/lib/env/env';

import { MAX_BODY_BYTES } from './body-limit';
import { clientIpFrom, networkOf } from './client-ip';
import { createConcurrencyLimiter } from './concurrency-limiter';
import { TOO_MANY_REQUESTS } from './rate-limiter';

const inProgress = createConcurrencyLimiter({ max: 20 });

// WARNING: read before the handler, which could answer without reading a body of undeclared size
async function exceedsBodyLimit(request: Request) {
  const declared = request.headers.get('content-length');

  if (declared !== null) {
    return Number(declared) > MAX_BODY_BYTES;
  }

  try {
    await request.clone().arrayBuffer();

    return false;
  } catch (error) {
    if (HTTPError.isError(error) && error.status === 413) {
      return true;
    }

    throw error;
  }
}

/** Refuse a request whose client has too many in progress, or whose body is too large. */
// oxlint-disable-next-line import/no-default-export
export default defineMiddleware(async ({ req }, next) => {
  const clientIp = env.CLIENT_IP_HEADER && clientIpFrom(req.headers.get(env.CLIENT_IP_HEADER));
  const response = req.runtime?.node?.res;

  // WARNING: a response already closed emits no `close` event, so its place would never be freed
  if (clientIp && response && !response.closed) {
    const network = networkOf(clientIp);

    if (!inProgress.enter(network)) {
      return new Response(TOO_MANY_REQUESTS, { status: 429 });
    }

    response.once('close', () => {
      inProgress.leave(network);
    });
  }

  if (await exceedsBodyLimit(req)) {
    return new Response('Requête trop volumineuse.', { status: 413 });
  }

  return next();
});
