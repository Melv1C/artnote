import { imageSize } from 'image-size';

/** An image's width and height in pixels, read from its header; null when unreadable. */
export function imageDimensions(bytes: Uint8Array) {
  try {
    const { width, height } = imageSize(bytes);
    return { width, height };
  } catch {
    return { width: null, height: null };
  }
}
