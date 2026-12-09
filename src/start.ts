import { env } from '@/lib/env';
import { robotsTag } from '@/lib/search-indexing';
import { createMiddleware, createStart } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';

// Sent on every response the app renders (not on static files). A full Content-Security-Policy is a separate piece of work.
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// Outside production, every response also tells crawlers not to index it (ALLOW_INDEXING)
const responseHeadersMiddleware = createMiddleware().server(({ next }) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) setResponseHeader(name, value);
  const tag = robotsTag(env.ALLOW_INDEXING);
  if (tag) setResponseHeader('X-Robots-Tag', tag);
  return next();
});

export const startInstance = createStart(() => ({
  requestMiddleware: [responseHeadersMiddleware],
}));
