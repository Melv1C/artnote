import type { ReactNode } from 'react';

import { useAuth } from '@/features/auth/hooks/use-auth';
import { hasRolePermission, type PermissionCheck } from '@/lib/auth/permissions';

interface PermissionGateProps {
  permissions: PermissionCheck;
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Render `children` only when the signed-in user's role grants `permissions`.
 * UI only: the server functions behind the UI enforce the same check.
 */
export function PermissionGate({ permissions, children, fallback = null }: PermissionGateProps) {
  const { user } = useAuth();

  return <>{user && hasRolePermission(user.role, permissions) ? children : fallback}</>;
}
