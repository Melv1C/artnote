import { matchesWords } from '@/lib/text/search-words';
import type { UserRole } from '@/schemas/enums';

import type { Account } from './user-accounts';

/** Filters of the dashboard's account list, applied in the browser; `all` leaves a filter off. */
export interface UserFilter {
  search: string;
  role: UserRole | 'all';
  emailVerified: 'all' | 'verified' | 'unverified';
  /** `suspended` includes suspensions that are over */
  status: 'all' | 'active' | 'suspended';
}

export const DEFAULT_USER_FILTER: UserFilter = {
  search: '',
  role: 'all',
  emailVerified: 'all',
  status: 'all',
};

/** The accounts matching every filter: each search word in the name or email (`matchesWords`). */
export function filterUsers<T extends Account>(accounts: T[], filter: UserFilter) {
  return accounts.filter(
    account =>
      matchesWords([account.name, account.email], filter.search) &&
      (filter.role === 'all' || account.role === filter.role) &&
      (filter.emailVerified === 'all' ||
        account.emailVerified === (filter.emailVerified === 'verified')) &&
      (filter.status === 'all' || (account.banned !== true) === (filter.status === 'active')),
  );
}

/** How many filters are on (search excluded: it has its own input). */
export const countActiveUserFilters = (filter: UserFilter) =>
  [filter.role, filter.emailVerified, filter.status].filter(value => value !== 'all').length;
