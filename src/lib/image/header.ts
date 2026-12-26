import { imageSize } from 'image-size';

import { IMAGE_FORMATS } from '@/schemas/image/limits';

/**
 * An image's format (MIME type) and its width and height in pixels, read from its bytes, not from
 * what the browser declares. Null when the bytes are not an image in an accepted format.
 * The size is the one a browser shows: a photo stored on its side has its width and height swapped.
 */
export function imageHeader(bytes: Uint8Array) {
  try {
    const { type, orientation = 1, ...stored } = imageSize(bytes);
    const onItsSide = orientation >= 5;
    const width = onItsSide ? stored.height : stored.width;
    const height = onItsSide ? stored.width : stored.height;
    const mimeType = type === 'jpg' ? 'image/jpeg' : `image/${type}`;

    return Object.hasOwn(IMAGE_FORMATS, mimeType) ? { mimeType, width, height } : null;
  } catch {
    return null;
  }
}
