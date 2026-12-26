const LARGEST_IMAGE = 1400;

/** Loads the image of a painting on a canvas, reduced to `largest` pixels on its longer side. */
export async function loadPainting(url: string, largest = LARGEST_IMAGE) {
  const image = new Image();

  image.crossOrigin = 'anonymous';

  image.src = url;

  await image.decode();

  const { naturalWidth, naturalHeight } = image;
  const scale = Math.min(1, largest / Math.max(naturalWidth, naturalHeight));
  const canvas = document.createElement('canvas');

  canvas.width = Math.max(1, Math.round(naturalWidth * scale));

  canvas.height = Math.max(1, Math.round(naturalHeight * scale));

  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas;
}
