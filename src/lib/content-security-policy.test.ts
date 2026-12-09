import { describe, expect, it } from 'vite-plus/test';
import { contentSecurityPolicy } from './content-security-policy';

describe('contentSecurityPolicy', () => {
  it('allows scripts from the app and inline scripts carrying the nonce', () => {
    expect(contentSecurityPolicy('abc', null)).toContain("script-src 'self' 'nonce-abc'");
  });

  it('allows images from the file host and Wikimedia Commons', () => {
    expect(contentSecurityPolicy('abc', 'https://files.artnote.melvyn.be/artnote')).toContain(
      "img-src 'self' data: blob: https://upload.wikimedia.org https://files.artnote.melvyn.be;",
    );
  });

  it('allows the OpenFreeMap tiles and styles', () => {
    expect(contentSecurityPolicy('abc', null)).toContain(
      "connect-src 'self' https://tiles.openfreemap.org",
    );
  });
});
