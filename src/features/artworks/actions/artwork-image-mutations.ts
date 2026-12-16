import { dashboardAccessMiddleware } from '@/lib/auth/functions';
import { readImageUpload, uploadPublicImage } from '@/lib/image/upload';
import { prisma } from '@/lib/db/prisma';
import { ImageSchema } from '@/schemas/image/image';
import { createServerFn } from '@tanstack/react-start';
import { ARTWORK_IMAGE_FOLDER } from '@/features/artworks/lib/image-folder';
import { z } from '@/lib/zod';

const ImageUploadSchema = z.instanceof(FormData);

/** Upload an image to the object storage and record it. Attach it to a notice through `updateArtwork`. */
export const uploadArtworkImage = createServerFn({ method: 'POST' })
  .middleware([dashboardAccessMiddleware])
  .validator(ImageUploadSchema)
  .handler(async ({ data: formData }) => {
    const file = await readImageUpload(formData);

    const upload = await uploadPublicImage(ARTWORK_IMAGE_FOLDER, file);

    const image = await prisma.image.create({
      data: {
        url: upload.url,
        size: file.size,
        mimeType: file.mimeType,
        width: file.width,
        height: file.height,
      },
    });

    return ImageSchema.parse(image);
  });
