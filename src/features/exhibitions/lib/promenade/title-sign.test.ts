import { describe, expect, it } from 'vite-plus/test';

import { TITLE_SIGN } from './room-size';
import { titleOnScreen } from './title-sign';
import { planWalk } from './walk';

const VIEWS = {
  phone: { width: 390, height: 844 },
  'phone on its side': { width: 844, height: 390 },
  computer: { width: 1280, height: 900 },
  'wide screen': { width: 2560, height: 1300 },
};

describe(titleOnScreen, () => {
  it.each(Object.entries(VIEWS))('keeps the tallest title on a %s, above its middle', (_, view) => {
    const { width, bottom } = titleOnScreen(planWalk({ items: [], startText: null }), view);
    const height = (TITLE_SIGN.maxHeight * width) / TITLE_SIGN.width;

    expect(width).toBeLessThan(view.width);

    expect(bottom).toBeLessThan(view.height / 2);

    expect(bottom - height).toBeGreaterThan(30);
  });
});
