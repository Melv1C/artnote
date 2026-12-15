import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { UserRoleSchema } from '@/schemas/enums';
import type { User } from '@/schemas/user/user';
import { USER_ROLE_LABELS } from '../lib/user-accounts';

export function RoleBadge({ role, className }: { role: User['role']; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        role === UserRoleSchema.enum.admin && 'border-primary/30 text-primary',
        className,
      )}
    >
      {USER_ROLE_LABELS[role]}
    </Badge>
  );
}
