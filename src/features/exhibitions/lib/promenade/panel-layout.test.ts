import { describe, expect, it } from 'vite-plus/test';

import { layoutPanel } from './panel-layout';

const measure = ({ text }: { text: string }) => text.length * 10;

const block = (text: string) => ({
  words: text.split(' ').map(word => [{ text: word, font: '20px serif' }]),
  lineHeight: 30,
  gap: 10,
});

const options = { width: 140, maxHeight: 200, padding: 20, measure };

const linesOf = ({ lines }: ReturnType<typeof layoutPanel>) =>
  lines.map(({ words }) => words.map(word => word.map(({ text }) => text).join('')).join(' '));

describe(layoutPanel, () => {
  it('breaks the text into lines as wide as the panel', () => {
    const panel = layoutPanel([block('un deux trois quatre'), block('cinq')], options);

    expect(linesOf(panel)).toStrictEqual(['un deux', 'trois', 'quatre', 'cinq']);

    expect(panel.cut).toBe(false);

    expect(panel.height).toBe(170);
  });

  it('ends with an ellipsis when the text goes on beyond the panel', () => {
    const panel = layoutPanel([block('un deux trois. quatre')], { ...options, maxHeight: 100 });

    expect(linesOf(panel)).toStrictEqual(['un deux', 'trois…']);

    expect(panel.cut).toBe(true);

    expect(panel.height).toBe(100);
  });

  it('keeps a word in two styles on one line', () => {
    const word = [
      { text: 'Agneau', font: 'italic 20px serif' },
      { text: ',', font: '20px serif' },
    ];

    const panel = layoutPanel(
      [{ words: [[{ text: 'grand', font: '20px serif' }], word], lineHeight: 30, gap: 0 }],
      options,
    );

    expect(linesOf(panel)).toStrictEqual(['grand', 'Agneau,']);
  });

  it('is an empty panel without text', () => {
    expect(layoutPanel([], options)).toStrictEqual({ lines: [], height: 40, cut: false });
  });
});
