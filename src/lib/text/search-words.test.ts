import { describe, expect, it } from 'vite-plus/test';

import { matchesWords, searchWords } from './search-words';

describe(searchWords, () => {
  it('splits on spaces only and drops empty words', () => {
    expect(searchWords('  Jan  van Eyck ')).toStrictEqual(['Jan', 'van', 'Eyck']);
    expect(searchWords('l’Agneau Saint-Bavon')).toStrictEqual(['l’Agneau', 'Saint-Bavon']);
  });

  it('keeps the first 5 words', () => {
    expect(searchWords('a b c d e f g')).toStrictEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('has no words without a text', () => {
    expect(searchWords(undefined)).toStrictEqual([]);
    expect(searchWords('   ')).toStrictEqual([]);
  });
});

describe(matchesWords, () => {
  const fields = ['L’Adoration de l’Agneau mystique', null, 'Huile sur panneau'];

  it('matches each word in any of the fields, in any order', () => {
    expect(matchesWords(fields, 'huile agneau')).toBe(true);
    expect(matchesWords(fields, 'agneau toile')).toBe(false);
  });

  it('ignores case, accents and the apostrophe’s style, as Postgres `unaccent` does', () => {
    expect(matchesWords(fields, "L'ADORATION")).toBe(true);
    expect(matchesWords(['Œuvre de Hélène'], 'oeuvre helene')).toBe(true);
  });

  it('matches everything without a word', () => {
    expect(matchesWords(fields, '  ')).toBe(true);
  });
});
