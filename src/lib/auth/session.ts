import '@tanstack/react-start/server-only';
import { getRequestHeaders } from '@tanstack/react-start/server';

import { parseSessionUser } from '@/schemas/user/user';

import { auth } from './server-auth';

/**
 * The signed-in user of the current request, or null. Server functions read the user from the
 * guard middleware's `context.user` instead of calling this again.
 */
export async function getUser() {
  const session = await auth.api.getSession({ headers: getRequestHeaders() });

  return parseSessionUser(session?.user);
}
