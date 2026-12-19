import { describe, expect, it } from 'vite-plus/test';

import type { Image } from '@/schemas/image/image';

import { exhibitionCover } from './exhibition-cover';

const image = (id: string) =>
  ({
    id,
    url: `https://example.com/${id}.png`,
    alt: null,
    caption: null,
    width: null,
    height: null,
    size: null,
    mimeType: null,
  }) satisfies Image;

const items = (...ids: (string | null)[]) => ids.map(id => ({ image: id ? image(id) : null }));

const coverIds = (exhibition: Parameters<typeof exhibitionCover>[0]) =>
  exhibitionCover(exhibition).map(({ id }) => id);

describe(exhibitionCover, () => {
  it('shows the first four item images, in item order', () => {
    expect(coverIds({ cover: null, items: items('a', 'b', 'c', 'd', 'e') })).toStrictEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
  });

  it('skips the items without an image', () => {
    expect(coverIds({ cover: null, items: items(null, 'a', null, 'b') })).toStrictEqual(['a', 'b']);
  });

  it('shows only the custom cover when there is one', () => {
    expect(coverIds({ cover: image('custom'), items: items('a', 'b') })).toStrictEqual(['custom']);
  });

  it('shows nothing without a custom cover or an item image', () => {
    expect(coverIds({ cover: null, items: items(null) })).toStrictEqual([]);
  });
});
