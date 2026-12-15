import { avatarPrefix } from '@/features/profile/actions/profile-mutations';
import { auth } from '@/lib/auth/server-auth';
import { requirePermission } from '@/lib/auth/functions';
import { deletePublicImage } from '@/lib/image/upload';
import { prisma } from '@/lib/db/prisma';
import { IdSchema } from '@/schemas/common';
import {
  BanUserSchema,
  SetUserRoleSchema,
  USER_HAS_CONTENT_ERROR,
  UserIdSchema,
} from '@/schemas/user/admin-inputs';
import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders } from '@tanstack/react-start/server';

// Admins act on other accounts only: these would lock them out of their own
function assertNotSelf(currentUserId: string, targetUserId: string) {
  if (currentUserId === targetUserId) {
    throw new Error('Action impossible sur votre propre compte');
  }
}

export const updateUserRole = createServerFn({ method: 'POST' })
  .middleware([requirePermission({ user: ['set-role'] })])
  .validator(SetUserRoleSchema)
  .handler(async ({ data: { userId, role }, context: { user } }) => {
    assertNotSelf(user.id, userId);
    await auth.api.setRole({ body: { userId, role }, headers: getRequestHeaders() });
  });

// The relations whose foreign keys forbid deleting the user
const CONTENT_RELATIONS = {
  artworks: true,
  artistsCreated: true,
  artistsUpdated: true,
  placesCreated: true,
  placesUpdated: true,
  termsCreated: true,
  termsUpdated: true,
} as const;

export const deleteUser = createServerFn({ method: 'POST' })
  .middleware([requirePermission({ user: ['delete'] })])
  .validator(IdSchema)
  .handler(async ({ data: userId, context: { user } }) => {
    assertNotSelf(user.id, userId);
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { image: true, _count: { select: CONTENT_RELATIONS } },
    });
    if (target && Object.values(target._count).some(count => count > 0)) {
      throw new Error(USER_HAS_CONTENT_ERROR);
    }
    await auth.api.removeUser({ body: { userId }, headers: getRequestHeaders() });
    await deletePublicImage(avatarPrefix(userId), target?.image ?? null);
  });

export const banUser = createServerFn({ method: 'POST' })
  .middleware([requirePermission({ user: ['ban'] })])
  .validator(BanUserSchema)
  .handler(async ({ data: { userId, banReason }, context: { user } }) => {
    assertNotSelf(user.id, userId);
    await auth.api.banUser({
      body: { userId, banReason },
      headers: getRequestHeaders(),
    });
  });

export const unbanUser = createServerFn({ method: 'POST' })
  .middleware([requirePermission({ user: ['ban'] })])
  .validator(UserIdSchema)
  .handler(async ({ data: { userId } }) => {
    await auth.api.unbanUser({ body: { userId }, headers: getRequestHeaders() });
  });

export const impersonateUser = createServerFn({ method: 'POST' })
  .middleware([requirePermission({ user: ['impersonate'] })])
  .validator(IdSchema)
  .handler(async ({ data: userId, context: { user } }) => {
    assertNotSelf(user.id, userId);
    await auth.api.impersonateUser({ body: { userId }, headers: getRequestHeaders() });
  });
