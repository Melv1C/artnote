import { createServerFn } from '@tanstack/react-start';

import { ARTWORK_IMAGE_FOLDER } from '@/features/artworks/lib/image-folder';
import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { deletePublicImage, readImageUpload, uploadPublicImage } from '@/lib/image/upload';
import { z } from '@/lib/zod';
import { ImageSchema } from '@/schemas/image/image';

const ImageUploadSchema = z.instanceof(FormData);

/** Upload an image to the object storage and record it. Attach it to a notice through `updateArtwork`. */
export const uploadArtworkImage = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(ImageUploadSchema)
  .handler(async ({ data: formData }) => {
    const file = await readImageUpload(formData);

    const upload = await uploadPublicImage(ARTWORK_IMAGE_FOLDER, file);

    const image = await prisma.image
      .create({
        data: {
          url: upload.url,
          size: file.size,
          mimeType: file.mimeType,
          width: file.width,
          height: file.height,
        },
      })
      .catch(async (error: unknown) => {
        await deletePublicImage(ARTWORK_IMAGE_FOLDER, upload.url);

        throw error;
      });

    return ImageSchema.parse(image);
  });
