import { describe, expect, it } from 'vite-plus/test';
import { drawnRegion, fitDetail, formatDetailRegion, parseDetailRegion } from './painting-detail';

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

describe('drawnRegion', () => {
  it('spans the two points of a drag in any direction, to 4 decimals', () => {
    expect(drawnRegion({ x: 0.6, y: 0.7 }, { x: 0.2, y: 0.3 })).toEqual({
      x: 0.2,
      y: 0.3,
      w: 0.4,
      h: 0.4,
    });
    expect(drawnRegion({ x: 0.123456, y: 0 }, { x: 0.5, y: 0.333333 })).toEqual({
      x: 0.1235,
      y: 0,
      w: 0.3765,
      h: 0.3333,
    });
  });

  it('keeps a drag that leaves the image inside it', () => {
    expect(drawnRegion({ x: 0.5, y: 0.5 }, { x: 1.4, y: -0.2 })).toEqual({
      x: 0.5,
      y: 0,
      w: 0.5,
      h: 0.5,
    });
  });
});

describe('formatDetailRegion', () => {
  it('writes the value that parseDetailRegion reads back', () => {
    const region = drawnRegion({ x: 0.33336, y: 0.1 }, { x: 1, y: 0.90001 });
    expect(formatDetailRegion(region)).toBe('0.3334,0.1,0.6666,0.8');
    expect(parseDetailRegion(formatDetailRegion(region))).toEqual(region);
  });
});

describe('fitDetail', () => {
  const screen = { left: 0, top: 0, width: 1000, height: 800 };
  const frame = { width: 1000, height: 800 };

  it('zooms until the whole rectangle fits the screen, centred', () => {
    // An 800 × 400 image shown at (100, 200); the detail is a 200 × 100 rectangle in its middle
    const image = { left: 100, top: 200, width: 800, height: 400 };
    const fit = fitDetail({ x: 0.375, y: 0.375, w: 0.25, h: 0.25 }, image, screen, frame, 6);
    // Width decides: 1000 / 200 = 5, while 800 / 100 = 8
    expect(fit.scale).toBe(5);
    // The rectangle's centre, (500, 400) at scale 1, lands on the screen's centre
    expect(500 * fit.scale + fit.x).toBe(500);
    expect(400 * fit.scale + fit.y).toBe(400);
  });

  it('zooms no further than the viewer allows, and never out', () => {
    const image = { left: 0, top: 0, width: 1000, height: 800 };
    expect(fitDetail({ x: 0.5, y: 0.5, w: 0.01, h: 0.01 }, image, screen, frame, 6).scale).toBe(6);
    expect(fitDetail({ x: 0, y: 0, w: 1, h: 1 }, image, screen, frame, 6)).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    });
  });

  it('fits the rectangle in the area the controls leave free, centred in it', () => {
    const image = { left: 0, top: 0, width: 1000, height: 800 };
    // Free from y = 100 to y = 500: the 200 × 200 detail fits at scale 2, centred on (500, 300)
    const free = { left: 0, top: 100, width: 1000, height: 400 };
    const fit = fitDetail({ x: 0.4, y: 0.375, w: 0.2, h: 0.25 }, image, free, frame, 6);
    expect(fit.scale).toBe(2);
    expect(500 * fit.scale + fit.x).toBe(500);
    expect(400 * fit.scale + fit.y).toBe(300);
  });

  it('keeps the painting over the screen when the detail touches an edge, the detail whole', () => {
    // A 600 × 800 painting centred on the screen; the detail is its bottom-left corner
    const image = { left: 200, top: 0, width: 600, height: 800 };
    const free = { left: 50, top: 50, width: 900, height: 600 };
    const fit = fitDetail({ x: 0, y: 0.9, w: 0.1, h: 0.1 }, image, free, frame, 20);
    // 60 × 80 at scale 7.5 gives 450 × 600, which the free area's height decides
    expect(fit.scale).toBe(7.5);
    // Centred, black would show to the left; the painting's left edge now meets the free area's
    expect(200 * fit.scale + fit.x).toBe(50);
    // Below, the detail stays whole: the painting ends where the free area does, behind the controls
    expect(800 * fit.scale + fit.y).toBe(650);
  });

  it('keeps a painting narrower than the screen centred on the detail', () => {
    const image = { left: 450, top: 0, width: 100, height: 800 };
    const fit = fitDetail({ x: 0, y: 0, w: 1, h: 0.5 }, image, screen, frame, 6);
    expect(fit.scale).toBe(2);
    expect(500 * fit.scale + fit.x).toBe(500);
    expect(200 * fit.scale + fit.y).toBe(400);
  });
});
