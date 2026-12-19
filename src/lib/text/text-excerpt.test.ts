import { describe, expect, it } from 'vite-plus/test';

import { textExcerpt } from './text-excerpt';

describe(textExcerpt, () => {
  it('keeps the headings, apart from the text after them', () => {
    expect(textExcerpt('<h2>Vers Anvers</h2><p>Une transition.</p>')).toBe(
      'Vers Anvers Une transition.',
    );
  });

  it('gives nothing for blank paragraphs', () => {
    expect(textExcerpt('<p> </p><p>&nbsp;</p>')).toBeNull();
  });
});
