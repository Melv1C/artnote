import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';

import { contentSecurityPolicy } from '@/lib/content-security-policy';
import { env } from '@/lib/env/env';
import { acceptsRequest } from '@/lib/request/limits';
import { TOO_MANY_REQUESTS } from '@/lib/request/rate-limiter';
import { robotsTag } from '@/lib/search-indexing';

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// WARNING: the Content-Security-Policy only reports its violations until staging shows none (#294)
const responseHeadersMiddleware = createMiddleware().server(async ({ next }) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    setResponseHeader(name, value);
  }

  const tag = robotsTag(env.ALLOW_INDEXING);

  if (tag) {
    setResponseHeader('X-Robots-Tag', tag);
  }

  const nonce = crypto.randomUUID();

  setResponseHeader(
    'Content-Security-Policy-Report-Only',
    contentSecurityPolicy(nonce, env.storage?.publicUrl ?? null),
  );

  return next({ context: { nonce } });
});

const requestLimitMiddleware = createMiddleware().server(async ({ next }) =>
  acceptsRequest() ? next() : new Response(TOO_MANY_REQUESTS, { status: 429 }),
);

const csrfMiddleware = createCsrfMiddleware({
  filter: ({ handlerType }) => handlerType === 'serverFn',
});

export const startInstance = createStart(() => ({
  requestMiddleware: [responseHeadersMiddleware, requestLimitMiddleware, csrfMiddleware],
}));
