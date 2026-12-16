import { Badge } from '@/components/ui/badge';
import { UserRoleSchema } from '@/schemas/enums';
import type { User } from '@/schemas/user/user';
import { USER_ROLE_LABELS } from '../lib/user-accounts';

export function RoleBadge({ role, className }: { role: User['role']; className?: string }) {
  return (
    <Badge
      variant={role === UserRoleSchema.enum.admin ? 'outline-primary' : 'outline'}
      className={className}
    >
      {USER_ROLE_LABELS[role]}
    </Badge>
  );
}
