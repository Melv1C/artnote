import { describe, expect, it } from 'vite-plus/test';

import { cartelDimensions, firstYear, oldestFirst, paintingSize } from './paintings';

const square = { width: 1000, height: 1000 };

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

describe(oldestFirst, () => {
  it('orders by year, then by title, and leaves notices without a year last', () => {
    const notices = [
      { title: 'Sans date', creationYear: null },
      { title: 'Élégie', creationYear: '1704' },
      { title: 'Zéphyr', creationYear: '1704' },
      { title: 'Vénus', creationYear: 'vers 1521' },
      { title: 'Fable', creationYear: '1704' },
    ];

    expect(oldestFirst(notices).map(({ title }) => title)).toStrictEqual([
      'Vénus',
      'Élégie',
      'Fable',
      'Zéphyr',
      'Sans date',
    ]);
  });
});

describe(paintingSize, () => {
  it.each([
    ['100 x 100 cm', 150],
    ['73,5 × 73.5 cm', 110.25],
    ['40 cm x 40 cm', 60],
    ['32 x 32 cm (41,3 x 30,7 cm avec cadres)', 48],
  ])('hangs %s at 1.5 units per cm', (dimensions, side) => {
    const { width, height } = paintingSize({ dimensions, image: square });

    expect(width).toBeCloseTo(side);
    expect(height).toBeCloseTo(side);
  });

  it('takes the proportions of the image, whichever side the notice gives first', () => {
    const image = { width: 2000, height: 1000 };
    const heightFirst = paintingSize({ dimensions: '50 x 100 cm', image });

    expect(heightFirst.width).toBeCloseTo(150);

    expect(heightFirst.height).toBeCloseTo(75);

    expect(paintingSize({ dimensions: '100 x 50 cm', image })).toStrictEqual(heightFirst);
  });

  it.each([null, 'Non mentionnées', 'Diamètre : 80 cm', '0 x 0 cm'])(
    'gives a medium size to a painting whose dimensions are %s',
    dimensions => {
      expect(paintingSize({ dimensions, image: square })).toStrictEqual({
        width: 165,
        height: 165,
      });
    },
  );

  it.each([
    ['350 × 461 cm', { width: 1920, height: 1404 }],
    ['300 x 900 cm', { width: 3000, height: 1000 }],
    ['400 x 100 cm', { width: 500, height: 2000 }],
  ])('reduces %s to fit the wall, in its proportions', (dimensions, image) => {
    const { width, height } = paintingSize({ dimensions, image });

    expect(width).toBeLessThanOrEqual(560);
    expect(height).toBeLessThanOrEqual(380);
    expect(width / height).toBeCloseTo(image.width / image.height);
  });
});

describe(cartelDimensions, () => {
  it.each([
    ['68 x 40 cm', '68 x 40 cm'],
    ['Diamètre : 80 cm', 'Diamètre : 80 cm'],
    ['Non mentionnées', 'Dimensions inconnues'],
    [null, 'Dimensions inconnues'],
  ])('gives %s as %s', (dimensions, shown) => {
    expect(cartelDimensions(dimensions)).toBe(shown);
  });
});
