import { contentSecurityPolicy } from '@/lib/content-security-policy';
import { env } from '@/lib/env/env';
import { robotsTag } from '@/lib/search-indexing';
import { createMiddleware, createStart } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';

// Sent on every response the app renders (not on static files)
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// Outside production, every response also tells crawlers not to index it (ALLOW_INDEXING).
// The Content-Security-Policy only reports its violations until staging shows none (#294).
// Its nonce reaches the inline scripts through the router (getRouter).
const responseHeadersMiddleware = createMiddleware().server(({ next }) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) setResponseHeader(name, value);
  const tag = robotsTag(env.ALLOW_INDEXING);
  if (tag) setResponseHeader('X-Robots-Tag', tag);
  const nonce = crypto.randomUUID();
  setResponseHeader(
    'Content-Security-Policy-Report-Only',
    contentSecurityPolicy(nonce, env.storage?.publicUrl ?? null),
  );
  return next({ context: { nonce } });
});

export const startInstance = createStart(() => ({
  requestMiddleware: [responseHeadersMiddleware],
}));
