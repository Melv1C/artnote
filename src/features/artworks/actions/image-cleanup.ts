import '@tanstack/react-start/server-only';
import { ARTWORK_IMAGE_FOLDER } from '@/features/artworks/lib/image-folder';
import { prisma } from '@/lib/db/prisma';
import { deletePublicImage } from '@/lib/image/upload';

const UNUSED_IMAGE_GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * Delete the images no notice or exhibition uses, uploaded over a day ago, with their files. An image whose file
 * fails to delete keeps its row, so the next run tries again. Run by the nightly cron.
 */
export async function deleteUnusedImages() {
  const unused = {
    artworks: { none: {} },
    exhibitionItems: { none: {} },
    exhibitions: { none: {} },
    createdAt: { lt: new Date(Date.now() - UNUSED_IMAGE_GRACE_MS) },
  };

  const images = await prisma.image.findMany({ where: unused, select: { id: true, url: true } });

  const counts = await Promise.all(
    images.map(async image => {
      if (!(await deletePublicImage(ARTWORK_IMAGE_FOLDER, image.url))) {
        return 0;
      }

      const { count } = await prisma.image.deleteMany({ where: { id: image.id, ...unused } });

      return count;
    }),
  );

  let deleted = 0;

  for (const count of counts) {
    deleted += count;
  }

  return deleted;
}
