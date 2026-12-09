/**
 * The Content-Security-Policy of every page. `nonce` marks the inline scripts the server renders;
 * `filesUrl` is the public URL of uploaded images, or null without storage.
 */
export function contentSecurityPolicy(nonce: string, filesUrl: string | null) {
  const files = filesUrl ? ` ${new URL(filesUrl).origin}` : '';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    // Components set inline styles (Radix, sonner, MapLibre)
    "style-src 'self' 'unsafe-inline'",
    // Seed and demo images are hotlinked from Wikimedia Commons; the map draws into blob: and data:
    `img-src 'self' data: blob: https://upload.wikimedia.org${files}`,
    // Map tiles, styles, glyphs and sprites (ADR 0013)
    "connect-src 'self' https://tiles.openfreemap.org",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
