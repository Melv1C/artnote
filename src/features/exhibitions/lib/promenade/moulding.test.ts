import { describe, expect, it } from 'vite-plus/test';

import { FRAMES, frameAt, mouldingPoints, reachOf } from './moulding';

const pointsOf = (flat: readonly number[]) =>
  Array.from({ length: flat.length / 3 }, (_, index) => flat.slice(index * 3, index * 3 + 3));

describe(mouldingPoints, () => {
  const points = pointsOf(mouldingPoints({ width: 200, height: 100, section: FRAMES.gilt }));

  it('leaves the opening clear', () => {
    const beyond = points.map(([x, y]) => Math.max(Math.abs(x) - 100, Math.abs(y) - 50));

    expect(Math.min(...beyond)).toBeCloseTo(0);
  });

  it('reaches as far out as its section', () => {
    expect(Math.max(...points.map(([x]) => x))).toBeCloseTo(100 + reachOf(FRAMES.gilt));

    expect(Math.min(...points.map(([, y]) => y))).toBeCloseTo(-50 - reachOf(FRAMES.gilt));
  });

  it('turns its front to the reader', () => {
    const face = [
      [0, 0],
      [10, 0],
    ] as const;

    const [a, b, c] = pointsOf(mouldingPoints({ width: 200, height: 100, section: face }));
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

    expect(turn).toBeGreaterThan(0);
  });
});

describe(frameAt, () => {
  it('mixes walnut among the gilt frames', () => {
    expect([0, 1, 2, 3, 4].map(index => frameAt(index))).toStrictEqual([
      'gilt',
      'walnut',
      'gilt',
      'gilt',
      'walnut',
    ]);
  });
});
