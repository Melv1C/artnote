import type { UserRole } from '@/schemas/enums';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrateur',
  user: 'Utilisateur',
};

export interface Account {
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  banned?: boolean | null;
  banExpires?: Date | null;
}

type AccountStatus = 'active' | 'suspended' | 'suspensionExpired';

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  active: 'Actif',
  suspended: 'Suspendu',
  suspensionExpired: 'Suspendu (expiré)',
};

/** Whether an account is suspended, its suspension over, or neither. */
export function accountStatus(account: Account, now: Date = new Date()) {
  if (account.banned !== true) {
    return 'active';
  }

  return account.banExpires && account.banExpires < now ? 'suspensionExpired' : 'suspended';
}
