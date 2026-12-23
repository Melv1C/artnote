import { describe, expect, it } from 'vite-plus/test';

import { sitemapXml } from './sitemap';

describe(sitemapXml, () => {
  const notices = [
    {
      id: 'n1',
      title: 'Paysage avec la chute d’Icare',
      updatedAt: new Date('2026-03-04T10:00:00Z'),
    },
  ];

  const xml = sitemapXml('https://artnote.melvyn.be', notices, [
    { id: 'e1', updatedAt: new Date('2026-05-06T10:00:00Z') },
  ]);

  it('lists the public pages', () => {
    for (const path of ['/', '/artworks', '/carte', '/about', '/confidentialite']) {
      expect(xml).toContain(`<url><loc>https://artnote.melvyn.be${path}</loc></url>`);
    }
  });

  it('lists each notice at its public URL with when it last changed', () => {
    expect(xml).toContain(
      '<url><loc>https://artnote.melvyn.be/artworks/n1/paysage-avec-la-chute-d-icare</loc><lastmod>2026-03-04T10:00:00.000Z</lastmod></url>',
    );
  });

  it('lists each exhibition with when it last changed', () => {
    expect(xml).toContain(
      '<url><loc>https://artnote.melvyn.be/expositions/e1</loc><lastmod>2026-05-06T10:00:00.000Z</lastmod></url>',
    );
  });

  it('lists the exhibitions page only once there is an exhibition', () => {
    const page = '<loc>https://artnote.melvyn.be/expositions</loc>';

    expect(xml).toContain(page);
    expect(sitemapXml('https://artnote.melvyn.be', notices, [])).not.toContain(page);
  });

  it('is a sitemaps.org url set', () => {
    expect(xml).toMatch(
      /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/u,
    );

    expect(xml).toMatch(/<\/urlset>\n$/u);
  });
});
