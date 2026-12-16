import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Ban, ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { DeleteMenuItem, RowMenu } from '@/components/data-table/row-actions';
import {
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import { useConfirm } from '@/components/use-confirm';
import {
  banUser,
  deleteUser,
  impersonateUser,
  unbanUser,
  updateUserRole,
} from '@/features/user-management/actions/user-mutations';
import { userKeys } from '@/features/user-management/hooks/use-users';
import { accountStatus, USER_ROLE_LABELS } from '@/features/user-management/lib/user-accounts';
import { runMutation } from '@/lib/run-mutation';
import { formatDuration } from '@/lib/text/plural';
import { UserRoleSchema, type UserRole } from '@/schemas/enums';
import { IMPERSONATION_SECONDS, USER_HAS_CONTENT_ERROR } from '@/schemas/user/admin-inputs';
import type { User } from '@/schemas/user/user';

import { BanDialog } from './ban-dialog';

export function UserRowActions({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const confirm = useConfirm();
  const [banning, setBanning] = useState(false);

  const refresh = async () =>
    Promise.all([queryClient.invalidateQueries({ queryKey: userKeys.all }), router.invalidate()]);

  const change = async (
    mutate: () => Promise<unknown>,
    messages: { success: string; failure: string },
  ) =>
    runMutation(async () => {
      await mutate();

      await refresh();
    }, messages);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(user.id);

      toast.success('ID utilisateur copié dans le presse-papiers', {
        description: `ID: ${user.id}`,
      });
    } catch (error) {
      console.error('Copying user id failed:', error);

      toast.error('Impossible de copier l’ID');
    }
  };

  const handleEditRole = async (role: UserRole) =>
    change(async () => updateUserRole({ data: { userId: user.id, role } }), {
      success: `Rôle mis à jour vers ${USER_ROLE_LABELS[role]}`,
      failure: 'Le rôle n’a pas pu être modifié.',
    });

  const handleBanUser = async (banReason: string | undefined) =>
    change(async () => banUser({ data: { userId: user.id, banReason } }), {
      success: 'Utilisateur suspendu',
      failure: 'L’utilisateur n’a pas pu être suspendu.',
    });

  const handleUnbanUser = async () =>
    change(async () => unbanUser({ data: { userId: user.id } }), {
      success: 'Suspension levée',
      failure: 'La suspension n’a pas pu être levée.',
    });

  const handleImpersonateUser = async () => {
    const confirmed = await confirm({
      title: `Se connecter en tant que ${user.name} ?`,
      description: `Vous verrez le site comme cette personne, pendant ${formatDuration(IMPERSONATION_SECONDS * 1000)} au plus.`,
      confirmLabel: 'Continuer',
    });

    if (!confirmed) {
      return;
    }

    await runMutation(
      async () => {
        await impersonateUser({ data: user.id });

        globalThis.location.reload();
      },
      { failure: 'La connexion en tant que cet utilisateur a échoué.' },
    );
  };

  return (
    <>
      <RowMenu>
        <DropdownMenuItem
          onClick={() => {
            void handleCopyId();
          }}
        >
          Copier l’ID utilisateur
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Modifier le rôle</DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent>
              {UserRoleSchema.options.map(role => (
                <DropdownMenuItem
                  key={role}
                  onClick={() => {
                    void handleEditRole(role);
                  }}
                  disabled={user.role === role}
                >
                  {USER_ROLE_LABELS[role]}
                  {user.role === role && ' (actuel)'}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            void handleImpersonateUser();
          }}
        >
          <UserCheck />
          Se faire passer pour
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {accountStatus(user) === 'suspended' ? (
          <DropdownMenuItem
            onClick={() => {
              void handleUnbanUser();
            }}
          >
            <ShieldCheck />
            Lever la suspension
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => setBanning(true)}>
            <Ban />
            Suspendre l’utilisateur
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DeleteMenuItem
          title={`Supprimer le compte de ${user.name} ?`}
          consequence="Le compte et ses sessions sont supprimés."
          confirmLabel="Supprimer le compte"
          onDelete={async () => {
            await deleteUser({ data: user.id });

            await refresh();
          }}
          messages={{
            deleted: 'Utilisateur supprimé',
            failed: error =>
              error instanceof Error && error.message === USER_HAS_CONTENT_ERROR
                ? USER_HAS_CONTENT_ERROR
                : 'L’utilisateur n’a pas pu être supprimé.',
          }}
        />
      </RowMenu>
      <BanDialog
        userName={user.name}
        open={banning}
        onOpenChange={setBanning}
        onBan={handleBanUser}
      />
    </>
  );
}
