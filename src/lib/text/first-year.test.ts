import { describe, expect, it } from 'vite-plus/test';

import { firstYear } from './first-year';

describe(firstYear, () => {
  it.each([
    ['1565', 1565],
    ['Vers 1500', 1500],
    ['vers 1690-1696', 1690],
    ['s.d. (c. 1880-1890)', 1880],
    ['XVIIe siècle', null],
    ['', null],
    [null, null],
  ])('reads %s', (date, year) => {
    expect(firstYear(date)).toBe(year);
  });
});
