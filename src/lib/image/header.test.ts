import { describe, expect, it } from 'vite-plus/test';

import { imageHeader } from './header';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR4nGP4z8AAQQxwFgBB0gX7h/C5SAAAAABJRU5ErkJggg==',
  'base64',
);

const GIF = Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');

const ROTATED_JPEG = Buffer.from(
  '/9j/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wBDAFA3PEY8MlBGQUZaVVBfeMiCeG5uePWvuZHI////////////////////////////////////////////////////2wBDAVVaWnhpeOuCguv/////////////////////////////////////////////////////////////////////////wAARCAACAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAT/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AIgAf//Z',
  'base64',
);

const bytes = (text: string) => new TextEncoder().encode(text);

describe(imageHeader, () => {
  it('reads the format and the size in pixels of an image', () => {
    expect(imageHeader(new Uint8Array(PNG))).toStrictEqual({
      mimeType: 'image/png',
      width: 3,
      height: 2,
    });

    expect(imageHeader(new Uint8Array(GIF))).toStrictEqual({
      mimeType: 'image/gif',
      width: 1,
      height: 1,
    });
  });

  it('gives the size a reader sees when the photo is stored on its side', () => {
    expect(imageHeader(new Uint8Array(ROTATED_JPEG))).toStrictEqual({
      mimeType: 'image/jpeg',
      width: 2,
      height: 3,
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
