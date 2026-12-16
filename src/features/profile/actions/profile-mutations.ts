import { createServerFn } from '@tanstack/react-start';

import { requireAuth } from '@/lib/auth/functions';
import { prisma } from '@/lib/db/prisma';
import { deletePublicImage, readImageUpload, uploadPublicImage } from '@/lib/image/upload';
import { z } from '@/lib/zod';
import { emptyToNull } from '@/schemas/common';
import { UserProfileFormSchema } from '@/schemas/user/profile-form';
import { UserSchema } from '@/schemas/user/user';

export const updateProfile = createServerFn({ method: 'POST' })
  .middleware([requireAuth])
  .validator(UserProfileFormSchema)
  .handler(async ({ data, context: { user } }) =>
    UserSchema.parse(
      await prisma.user.update({
        where: { id: user.id },
        data: { name: data.name, bio: emptyToNull(data.bio), cv: emptyToNull(data.cv) },
      }),
    ),
  );

// WARNING: a reader can set `image` through Better Auth: delete only keys with their own user prefix
export const avatarPrefix = (userId: string) => `avatars/${userId}-`;

export const uploadAvatar = createServerFn({ method: 'POST' })
  .middleware([requireAuth])
  .validator(z.instanceof(FormData))
  .handler(async ({ data: formData, context: { user } }) => {
    const prefix = avatarPrefix(user.id);

    const upload = await uploadPublicImage(prefix, await readImageUpload(formData));

    const previous = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { image: true },
    });

    await prisma.user.update({ where: { id: user.id }, data: { image: upload.url } });

    await deletePublicImage(prefix, previous.image);

    return { url: upload.url };
  });
