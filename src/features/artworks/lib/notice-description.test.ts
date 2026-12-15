import { describe, expect, it } from 'vite-plus/test';
import { noticeDescription } from './notice-description';

describe('noticeDescription', () => {
  it('reads a short notice whole, without its markup', () => {
    const html =
      '<p>Le <span data-term-id="t1">polyptyque</span> ouvert présente <span data-detail-image="i1" data-detail-region="0,0,1,1">l’Agneau</span>, <strong>entouré</strong> de fidèles.</p>';

    expect(noticeDescription(html)).toBe(
      'Le polyptyque ouvert présente l’Agneau, entouré de fidèles.',
    );
  });

  it('leaves out headings and footnotes, and separates blocks', () => {
    const html =
      '<h2>Contexte</h2><p>Peint au XV<sup>e</sup> siècle<sup id="fnref:1"><a class="footnote-ref" href="#fn:1" data-reference-number="1">1</a></sup>.</p><ul><li><p>Un retable</p></li></ul><ol class="footnotes"><li id="fn:1"><p>Selon Dhanens.</p></li></ol>';

    expect(noticeDescription(html)).toBe('Peint au XVe siècle. Un retable');
  });

  it('cuts a long notice at the last whole word within 160 characters', () => {
    const words =
      'Sous la neige, un village flamand se presse devant l’auberge où l’on se fait recenser ; Marie et Joseph passent presque inaperçus parmi les villageois';

    const description = noticeDescription(
      `<p>${words} et leurs enfants qui jouent sur la glace.</p>`,
    );

    expect(description).toBe(`${words} et leurs…`);
    expect(description).toHaveLength(160);
  });

  it('gives nothing for a notice without text', () => {
    expect(noticeDescription('<h2>Contexte</h2><p></p>')).toBeNull();
    expect(noticeDescription(null)).toBeNull();
  });

  it('decodes the entities the editor writes', () => {
    expect(
      noticeDescription(
        '<p>Rouge &amp; or&nbsp;: «&nbsp;&lt;3&gt;&nbsp;» &#39;x&#39; &quot;y&quot;</p>',
      ),
    ).toBe('Rouge & or : « <3> » \'x\' "y"');
  });
});
