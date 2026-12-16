import { imageSize } from 'image-size';

import { IMAGE_FORMATS } from '@/schemas/image/limits';

/**
 * An image's format (MIME type) and its width and height in pixels, read from its bytes, not from
 * what the browser declares. Null when the bytes are not an image in an accepted format.
 */
export function imageHeader(bytes: Uint8Array) {
  try {
    const { type, width, height } = imageSize(bytes);
    const mimeType = type === 'jpg' ? 'image/jpeg' : `image/${type}`;

    return Object.hasOwn(IMAGE_FORMATS, mimeType) ? { mimeType, width, height } : null;
  } catch {
    return null;
  }
}
