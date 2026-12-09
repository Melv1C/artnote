import { describe, expect, it } from 'vite-plus/test';
import { imageHeader } from './image-header';

// A 3×2 PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR4nGP4z8AAQQxwFgBB0gX7h/C5SAAAAABJRU5ErkJggg==',
  'base64',
);
// A 1×1 GIF
const GIF = Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');

const bytes = (text: string) => new TextEncoder().encode(text);

describe('imageHeader', () => {
  it('reads the format and the size in pixels of an image', () => {
    expect(imageHeader(new Uint8Array(PNG))).toEqual({
      mimeType: 'image/png',
      width: 3,
      height: 2,
    });
    expect(imageHeader(new Uint8Array(GIF))).toEqual({
      mimeType: 'image/gif',
      width: 1,
      height: 1,
    });
  });

  it('refuses a file that is not an image', () => {
    expect(imageHeader(bytes('not an image'))).toBeNull();
    expect(imageHeader(bytes('<!doctype html><script>alert(1)</script>'))).toBeNull();
  });

  it('refuses an image in a format that uploads do not accept', () => {
    expect(
      imageHeader(bytes('<svg xmlns="http://www.w3.org/2000/svg" width="3" height="2"/>')),
    ).toBeNull();
  });
});
