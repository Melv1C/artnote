import { describe, expect, it } from 'vite-plus/test';

import { contentUsage } from './content-usage';

describe(contentUsage, () => {
  it.each([
    [0, 0, '0 notice'],
    [3, 0, '3 notices'],
    [0, 1, '1 œuvre d’exposition'],
    [1, 2, '1 notice et 2 œuvres d’exposition'],
  ])('names %i notices and %i exhibition items: %s', (notices, exhibitionItems, text) => {
    expect(contentUsage(notices, exhibitionItems)).toBe(text);
  });
});
