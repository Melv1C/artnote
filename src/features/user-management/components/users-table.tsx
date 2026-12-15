import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/user-avatar';
import { formatShortDate } from '@/lib/text/format';
import { DASHBOARD_PAGE_SIZE } from '@/lib/db/pagination';
import { UserRoleSchema } from '@/schemas/enums';
import type { User } from '@/schemas/user/user';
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
import { ACCOUNT_STATUS_LABELS, accountStatus } from '../lib/user-accounts';
import { UserRowActions } from './user-row-actions';
import { SortableHeader } from './sortable-header';
import { RoleBadge } from './role-badge';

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
    meta: { className: 'whitespace-normal' },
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
    meta: { className: 'hidden @4xl:table-cell' },
    cell: ({ row }) => <div className="lowercase">{row.original.email}</div>,
  },
  {
    id: 'role',
    header: 'Rôle',
    meta: { className: 'hidden @lg:table-cell' },
    cell: ({ row }) => <RoleBadge role={row.original.role} />,
  },
  {
    id: 'emailVerified',
    header: 'Email vérifié',
    meta: { className: 'hidden @5xl:table-cell' },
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
    meta: { className: 'hidden @4xl:table-cell' },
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
    meta: { className: 'hidden @2xl:table-cell' },
    cell: ({ row }) => formatShortDate(row.original.createdAt),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    meta: { className: 'w-14 text-right' },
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
