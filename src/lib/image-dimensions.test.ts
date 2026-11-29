import { describe, expect, it } from 'vite-plus/test';
import { imageDimensions } from './image-dimensions';

// A 3×2 PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR4nGP4z8AAQQxwFgBB0gX7h/C5SAAAAABJRU5ErkJggg==',
  'base64',
);

describe('imageDimensions', () => {
  it('reads the width and height of an image in pixels', () => {
    expect(imageDimensions(new Uint8Array(PNG))).toEqual({ width: 3, height: 2 });
  });

  it('leaves them unknown when the file is not a readable image', () => {
    expect(imageDimensions(new TextEncoder().encode('not an image'))).toEqual({
      width: null,
      height: null,
    });
  });
});
