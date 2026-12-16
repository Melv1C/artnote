import {
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/user-avatar';
import { ACCOUNT_STATUS_LABELS, accountStatus } from '@/features/user-management/lib/user-accounts';
import { DASHBOARD_PAGE_SIZE } from '@/lib/db/pagination';
import { formatShortDate } from '@/lib/text/format';
import { UserRoleSchema } from '@/schemas/enums';
import type { User } from '@/schemas/user/user';

import { RoleBadge } from './role-badge';
import { SortableHeader } from './sortable-header';
import { UserRowActions } from './user-row-actions';

const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

export type Features = typeof features;

const columns: ColumnDef<Features, User>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => <SortableHeader column={column} label="Nom" />,
    meta: { layout: { wrap: true } },
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <UserAvatar user={row.original} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium">{row.original.name}</span>
            {row.original.role === UserRoleSchema.enum.admin && (
              <RoleBadge role={row.original.role} className="@lg:hidden" />
            )}
            {accountStatus(row.original) !== 'active' && (
              <Badge variant="destructive" className="@4xl:hidden">
                {ACCOUNT_STATUS_LABELS[accountStatus(row.original)]}
              </Badge>
            )}
          </div>
          <div className="text-xs text-muted-foreground lowercase @4xl:hidden">
            {row.original.email}
          </div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: 'email',
    header: ({ column }) => <SortableHeader column={column} label="Email" />,
    meta: { layout: { from: '4xl' } },
    cell: ({ row }) => <div className="lowercase">{row.original.email}</div>,
  },
  {
    id: 'role',
    header: 'Rôle',
    meta: { layout: { from: 'lg' } },
    cell: ({ row }) => <RoleBadge role={row.original.role} />,
  },
  {
    id: 'emailVerified',
    header: 'Email vérifié',
    meta: { layout: { from: '5xl' } },
    cell: ({ row }) =>
      row.original.emailVerified ? (
        <span className="text-sm">Vérifié</span>
      ) : (
        <span className="text-sm text-muted-foreground">Non vérifié</span>
      ),
  },
  {
    id: 'status',
    header: 'Statut',
    meta: { layout: { from: '4xl' } },
    cell: ({ row }) => {
      const status = accountStatus(row.original);

      return status === 'active' ? (
        <span className="text-sm">{ACCOUNT_STATUS_LABELS.active}</span>
      ) : (
        <Badge variant="destructive">{ACCOUNT_STATUS_LABELS[status]}</Badge>
      );
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => <SortableHeader column={column} label="Date d’inscription" />,
    meta: { layout: { from: '2xl' } },
    cell: ({ row }) => formatShortDate(row.original.createdAt),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    meta: { layout: { actions: true } },
    cell: ({ row }) => <UserRowActions user={row.original} />,
  },
];

/** The accounts table: sorted by a column header, one 1-based `page` at a time. */
export function useUsersTable(users: User[], page: number) {
  const [sorting, setSorting] = useState<SortingState>([]);

  return useTable({
    features,
    data: users,
    columns,
    getRowId: user => user.id,
    onSortingChange: setSorting,
    state: { sorting, pagination: { pageIndex: page - 1, pageSize: DASHBOARD_PAGE_SIZE } },
  });
}
