import { describe, expect, it } from 'vite-plus/test';

import { formatDuration, plural } from './plural';

describe(formatDuration, () => {
  it.each([
    [30 * 1000, '30 secondes'],
    [60 * 1000, '1 minute'],
    [90 * 1000, '90 secondes'],
    [30 * 60 * 1000, '30 minutes'],
    [24 * 60 * 60 * 1000, '24 heures'],
    [7 * 24 * 60 * 60 * 1000, '1 semaine'],
  ])('counts %i ms in the largest whole unit: %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });
});

describe(plural, () => {
  it('keeps zero and one singular, as French does', () => {
    expect(plural(0, 'notice')).toBe('0 notice');
    expect(plural(1, 'notice')).toBe('1 notice');
    expect(plural(2, 'notice')).toBe('2 notices');
  });

  it('takes an irregular plural', () => {
    expect(plural(3, 'compte sélectionné', 'comptes sélectionnés')).toBe('3 comptes sélectionnés');
  });
});
