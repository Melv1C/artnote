import { z } from '@/lib/zod';
import { IdSchema } from '@/schemas/common';
import { UserRoleSchema } from '@/schemas/enums';

/** Why `deleteUser` refuses an account that notices or audit ids still reference */
export const USER_HAS_CONTENT_ERROR =
  'Cet utilisateur a écrit des notices ou des expositions, ou modifié des artistes, lieux ou termes : il ne peut pas être supprimé. Suspendez-le plutôt.';

/** How long an admin may act as another account. */
export const IMPERSONATION_SECONDS = 60 * 60;

/** How long a suspension lasts: Better Auth lifts it after that. */
export const SUSPENSION_SECONDS = 7 * 24 * 60 * 60;

export const UserIdSchema = z.object({ userId: IdSchema });

export const SetUserRoleSchema = UserIdSchema.extend({ role: UserRoleSchema });

export const BanUserSchema = UserIdSchema.extend({
  banReason: z.string().max(500).optional(),
});
