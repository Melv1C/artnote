import '@tanstack/react-start/server-only';
import { deletePublicImage } from '@/lib/image-upload';
import { prisma } from '@/lib/prisma';

/** The storage folder of notice images, which `uploadArtworkImage` writes to. */
export const ARTWORK_IMAGE_FOLDER = 'artworks/';

/** An unused image is kept a day, so an upload in an editor that is still open is not deleted. */
const UNUSED_IMAGE_GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * Delete the images no notice uses, uploaded over a day ago, with their files. An image whose file
 * fails to delete keeps its row, so the next run tries again. Run by the nightly cron.
 */
export async function deleteUnusedImages(): Promise<number> {
  const unused = {
    artworks: { none: {} },
    createdAt: { lt: new Date(Date.now() - UNUSED_IMAGE_GRACE_MS) },
  };
  const images = await prisma.image.findMany({ where: unused, select: { id: true, url: true } });
  let deleted = 0;
  for (const image of images) {
    if (!(await deletePublicImage(ARTWORK_IMAGE_FOLDER, image.url))) continue;
    const { count } = await prisma.image.deleteMany({ where: { id: image.id, ...unused } });
    deleted += count;
  }
  return deleted;
}
