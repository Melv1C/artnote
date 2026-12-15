/**
 * The Content-Security-Policy of every page. `nonce` marks the inline scripts the server renders;
 * `filesUrl` is the public URL of uploaded images, or null without storage.
 */
export function contentSecurityPolicy(nonce: string, filesUrl: string | null) {
  const files = filesUrl ? ` ${new URL(filesUrl).origin}` : '';

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://upload.wikimedia.org${files}`,
    "connect-src 'self' https://tiles.openfreemap.org",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
