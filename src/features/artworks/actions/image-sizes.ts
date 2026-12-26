import '@tanstack/react-start/server-only';
import { ARTWORK_IMAGE_FOLDER } from '@/features/artworks/lib/image-folder';
import { prisma } from '@/lib/db/prisma';
import { measurePublicImage } from '@/lib/image/upload';

/**
 * Save the width and height of the images in our storage recorded without them, and return how many were measured.
 * An image that can't be read keeps its missing size, so the next run tries again. Run by the nightly cron.
 */
export async function measureImages() {
  const images = await prisma.image.findMany({
    where: { OR: [{ width: null }, { height: null }] },
    select: { id: true, url: true },
  });

  const counts = await Promise.all(
    images.map(async image => {
      const size = await measurePublicImage(ARTWORK_IMAGE_FOLDER, image.url);

      if (!size) {
        return 0;
      }

      const { count } = await prisma.image.updateMany({ where: { id: image.id }, data: size });

      return count;
    }),
  );

  let measured = 0;

  for (const count of counts) {
    measured += count;
  }

  return measured;
}
