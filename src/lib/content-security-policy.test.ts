import { describe, expect, it } from 'vite-plus/test';

import { contentSecurityPolicy } from './content-security-policy';

const sources = (policy: string, directive: string) =>
  policy
    .split(';')
    .map(part => part.trim().split(/\s+/u))
    .find(([name]) => name === directive)
    ?.slice(1);

describe(contentSecurityPolicy, () => {
  it('allows scripts from the app and inline scripts carrying the nonce', () => {
    expect(contentSecurityPolicy('abc', null)).toContain("script-src 'self' 'nonce-abc'");
  });

  it('allows images from the file host and Wikimedia Commons', () => {
    expect(
      sources(contentSecurityPolicy('abc', 'https://files.artnote.melvyn.be/artnote'), 'img-src'),
    ).toStrictEqual(
      expect.arrayContaining(['https://upload.wikimedia.org', 'https://files.artnote.melvyn.be']),
    );
  });

  it('allows the OpenFreeMap tiles and styles', () => {
    expect(contentSecurityPolicy('abc', null)).toContain(
      "connect-src 'self' https://tiles.openfreemap.org",
    );
  });
});
