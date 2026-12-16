import { describe, expect, it } from 'vite-plus/test';

import { feedXml } from './feed';

const SITE = 'https://artnote.melvyn.be';

const icarus = {
  id: 'n1',
  title: 'Paysage avec la chute d’Icare',
  notice: '<p>Au premier plan, un laboureur.</p>',
  publishedAt: new Date('2026-03-04T10:00:00Z'),
  artists: [{ artist: { firstName: 'Pieter', lastName: 'Bruegel' } }],
  images: [
    {
      isMain: false,
      image: { url: 'https://files.example/other.jpg', size: 1, mimeType: 'image/png' },
    },
    {
      isMain: true,
      image: { url: 'https://files.example/icare.jpg', size: 2048, mimeType: 'image/jpeg' },
    },
  ],
};

describe(feedXml, () => {
  const xml = feedXml(SITE, [icarus]);

  it('is an RSS 2.0 document', () => {
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0">/u);
    expect(xml).toMatch(/<\/rss>\n$/u);
  });

  it('is a channel about ArtNote, in Belgian French', () => {
    expect(xml).toContain('<title>ArtNote</title>');
    expect(xml).toContain(`<link>${SITE}/</link>`);
    expect(xml).toContain('<language>fr-BE</language>');
    expect(xml).toContain('<lastBuildDate>Wed, 04 Mar 2026 10:00:00 GMT</lastBuildDate>');
  });

  it('links each notice to its public page, marked as coming from the feed', () => {
    expect(xml).toContain(
      `<link>${SITE}/artworks/n1/paysage-avec-la-chute-d-icare?utm_source=rss</link>`,
    );

    expect(xml).toContain('<guid isPermaLink="false">n1</guid>');
    expect(xml).toContain('<pubDate>Wed, 04 Mar 2026 10:00:00 GMT</pubDate>');
  });

  it('describes a notice with its text, names its artists and attaches its main image', () => {
    expect(xml).toContain('<description>Au premier plan, un laboureur.</description>');
    expect(xml).toContain('<category>Pieter Bruegel</category>');

    expect(xml).toContain(
      '<enclosure url="https://files.example/icare.jpg" length="2048" type="image/jpeg"/>',
    );
  });

  it('falls back to an invitation when a notice has no text', () => {
    expect(feedXml(SITE, [{ ...icarus, notice: null }])).toContain(
      '<description>Découvrez la notice &quot;Paysage avec la chute d’Icare&quot; de Pieter Bruegel.</description>',
    );
  });

  it('escapes markup in titles', () => {
    expect(feedXml(SITE, [{ ...icarus, title: 'Fleurs <rouges> & bleues' }])).toContain(
      '<title>Fleurs &lt;rouges&gt; &amp; bleues</title>',
    );
  });

  it('gives an image of unknown size a zero length, and drops one of unknown type', () => {
    const image = (size: number | null, mimeType: string | null) =>
      feedXml(SITE, [
        {
          ...icarus,
          images: [{ isMain: true, image: { url: 'https://x/a.jpg', size, mimeType } }],
        },
      ]);

    expect(image(null, 'image/jpeg')).toContain('length="0" type="image/jpeg"');
    expect(image(10, null)).not.toContain('<enclosure');
    expect(feedXml(SITE, [{ ...icarus, images: [] }])).not.toContain('<enclosure');
  });

  it('is an empty channel without notices', () => {
    const empty = feedXml(SITE, []);

    expect(empty).not.toContain('<item>');
    expect(empty).not.toContain('<lastBuildDate>');
  });
});
