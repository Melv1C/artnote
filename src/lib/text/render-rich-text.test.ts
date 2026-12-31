import { describe, expect, it } from 'vite-plus/test';

import { renderRichText } from './render-rich-text';

describe(renderRichText, () => {
  it('drops the markup the editor does not allow', () => {
    const html = renderRichText(
      '<p onclick="alert(1)">Un <strong>texte</strong> <a href="javascript:alert(1)">piégé</a></p>' +
        '<script>alert(1)</script><img src="x" onerror="alert(1)"><iframe src="https://a.be"></iframe>',
    );

    expect(html).toBe('<p class="leading-relaxed">Un <strong>texte</strong> piégé</p>');
  });

  it('shows a link on an address as its site', () => {
    expect(renderRichText('<p><a href="https://a.be/b/c">https://a.be/b/c</a></p>')).toMatch(
      /href="https:\/\/a\.be\/b\/c">a\.be<\/a>/u,
    );
  });

  it('keeps escaped markup as text', () => {
    expect(renderRichText('<p>&lt;script&gt; &amp; "guillemets"</p>')).toBe(
      '<p class="leading-relaxed">&lt;script&gt; &amp; "guillemets"</p>',
    );
  });

  it('keeps the height of a blank line', () => {
    expect(renderRichText('<p>a</p><p></p><p>b</p>')).toContain(
      '<p class="leading-relaxed"><br></p>',
    );
  });

  it.each([null, '', ' ', '<p></p>'])('has nothing to read in %j', html => {
    expect(renderRichText(html)).toBeNull();
  });
});
