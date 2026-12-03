import { describe, expect, it } from 'vite-plus/test';
import { sameTermLabel } from './term-label';

describe('sameTermLabel', () => {
  it('ignores case and accents', () => {
    expect(sameTermLabel('Empâtement', 'empatement')).toBe(true);
    expect(sameTermLabel('GLACIS', 'glacis')).toBe(true);
  });

  it('tells different labels apart', () => {
    expect(sameTermLabel('glacis', 'glaçure')).toBe(false);
    expect(sameTermLabel('glacis', 'glacis vert')).toBe(false);
  });
});
