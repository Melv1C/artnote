import { describe, expect, it } from 'vite-plus/test';
import { fitDetail, parseDetailRegion } from './painting-detail';

describe('parseDetailRegion', () => {
  it('reads a rectangle in fractions of the image', () => {
    expect(parseDetailRegion('0.455,0.68,0.09,0.1')).toEqual({
      x: 0.455,
      y: 0.68,
      w: 0.09,
      h: 0.1,
    });
    expect(parseDetailRegion('0, 0, 1, 1')).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    expect(parseDetailRegion('0.7,0.1,0.3,0.2')).toEqual({ x: 0.7, y: 0.1, w: 0.3, h: 0.2 });
  });

  it('refuses a value that is not a rectangle inside the image', () => {
    for (const value of [
      null,
      undefined,
      '',
      '0.1,0.1,0.2',
      '0.1,0.1,0.2,0.2,0.2',
      'a,0.1,0.2,0.2',
      '0.1,,0.2,0.2',
      '-0.1,0.1,0.2,0.2',
      '0.1,0.1,0,0.2',
      '0.9,0.1,0.2,0.2',
      '0.1,0.9,0.2,0.2',
    ])
      expect(parseDetailRegion(value), String(value)).toBeNull();
  });
});

describe('fitDetail', () => {
  const screen = { width: 1000, height: 800 };

  it('zooms until the whole rectangle fits the screen, centred', () => {
    // An 800 × 400 image shown at (100, 200); the detail is its 200 × 100 top-left quarter
    const image = { left: 100, top: 200, width: 800, height: 400 };
    const fit = fitDetail({ x: 0, y: 0, w: 0.25, h: 0.25 }, image, screen, 6);
    // Width decides: 1000 / 200 = 5, while 800 / 100 = 8
    expect(fit.scale).toBe(5);
    // The rectangle's centre, (200, 250) at scale 1, lands on the screen's centre
    expect(200 * fit.scale + fit.x).toBe(500);
    expect(250 * fit.scale + fit.y).toBe(400);
  });

  it('zooms no further than the viewer allows, and never out', () => {
    const image = { left: 0, top: 0, width: 1000, height: 800 };
    expect(fitDetail({ x: 0.5, y: 0.5, w: 0.01, h: 0.01 }, image, screen, 6).scale).toBe(6);
    expect(fitDetail({ x: 0, y: 0, w: 1, h: 1 }, image, screen, 6)).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    });
  });
});
