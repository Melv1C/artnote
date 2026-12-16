import { Link } from '@tanstack/react-router';
import { Bookmark, LayoutDashboard, LogOut, UserRound } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserAvatar } from '@/components/user-avatar';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { DASHBOARD_PERMISSIONS } from '@/lib/auth/permissions';
import type { User } from '@/schemas/user/user';

import { PermissionGate } from './permission-gate';

export function UserButton({ user }: { user: Pick<User, 'name' | 'email' | 'image'> }) {
  const signOut = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          shape="pill"
          className="relative size-9 p-0"
          aria-label={`Compte de ${user.name}`}
        >
          <UserAvatar user={user} ring className="size-9" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end">
        <DropdownMenuLabel>
          <div className="flex flex-col gap-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserRound />
            Mon profil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/notices-enregistrees">
            <Bookmark />
            Notices enregistrées
          </Link>
        </DropdownMenuItem>
        <PermissionGate permissions={DASHBOARD_PERMISSIONS}>
          <DropdownMenuItem asChild>
            <Link to="/dashboard">
              <LayoutDashboard />
              Tableau de bord
            </Link>
          </DropdownMenuItem>
        </PermissionGate>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            void signOut();
          }}
        >
          <LogOut />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
