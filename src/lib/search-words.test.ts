import { describe, expect, it } from 'vite-plus/test';
import { searchWords } from './search-words';

describe('searchWords', () => {
  it('splits on spaces only and drops empty words', () => {
    expect(searchWords('  Jan  van Eyck ')).toEqual(['Jan', 'van', 'Eyck']);
    expect(searchWords('l’Agneau Saint-Bavon')).toEqual(['l’Agneau', 'Saint-Bavon']);
  });

  it('keeps the first 5 words', () => {
    expect(searchWords('a b c d e f g')).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('has no words without a text', () => {
    expect(searchWords(undefined)).toEqual([]);
    expect(searchWords('   ')).toEqual([]);
  });
});
