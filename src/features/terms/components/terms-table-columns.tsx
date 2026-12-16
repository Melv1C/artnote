import { Link } from '@tanstack/react-router';

import type { PagedColumnDef } from '@/components/data-table/paged-table';
import { plural } from '@/lib/text/plural';
import type { TermWithUsage } from '@/schemas/term/term';

import { TermRowActions } from './term-row-actions';

export const columns: PagedColumnDef<TermWithUsage>[] = [
  {
    id: 'label',
    header: 'Terme',
    cell: ({ row }) => (
      <Link
        to="/dashboard/terms/$termId"
        params={{ termId: row.original.id }}
        className="font-medium hover:underline"
      >
        {row.original.label}
      </Link>
    ),
  },
  {
    id: 'definition',
    header: 'Définition',
    meta: { layout: { from: '2xl', wrap: true } },
    cell: ({ row }) => (
      <p className="line-clamp-2 text-muted-foreground">{row.original.definition}</p>
    ),
  },
  {
    id: 'usageCount',
    header: 'Utilisation',
    cell: ({ row }) => plural(row.original.usageCount, 'notice'),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    meta: { layout: { actions: true } },
    cell: ({ row }) => <TermRowActions term={row.original} />,
  },
];
