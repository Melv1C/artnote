import { useMemo } from 'react';

import { useSession } from '@/lib/auth/client';
import { canViewDashboard } from '@/lib/auth/permissions';
import { parseSessionUser } from '@/schemas/user/user';

/** The signed-in user in the browser. UI only: server functions check the session again. */
export function useAuth() {
  const { data: session, isPending, refetch } = useSession();
  const user = useMemo(() => parseSessionUser(session?.user), [session?.user]);

  return {
    user,
    isLoading: isPending,
    canViewDashboard: canViewDashboard(user),
    refetch,
  };
}
