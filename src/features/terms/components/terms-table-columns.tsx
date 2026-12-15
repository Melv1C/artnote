import { DeleteMenuItem, EditMenuItem, RowMenu } from '@/components/data-table/row-actions';
import type { PagedColumnDef } from '@/components/data-table/paged-table';
import { plural } from '@/lib/text/plural';
import type { TermWithUsage } from '@/schemas/term/term';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { deleteTerm } from '../actions/term-mutations';
import { termKeys } from '../hooks/use-terms';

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
    meta: { className: 'hidden @2xl:table-cell whitespace-normal' },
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
    meta: { className: 'w-14 text-right' },
    cell: ({ row }) => <TermRowActions term={row.original} />,
  },
];

function TermRowActions({ term }: { term: TermWithUsage }) {
  const queryClient = useQueryClient();

  return (
    <RowMenu>
      <EditMenuItem link={<Link to="/dashboard/terms/$termId" params={{ termId: term.id }} />} />
      <DeleteMenuItem
        title={`Supprimer « ${term.label} » ?`}
        consequence={`Ce terme est utilisé dans ${plural(term.usageCount, 'notice')}.`}
        onDelete={async () => {
          await deleteTerm({ data: term.id });

          await queryClient.invalidateQueries({ queryKey: termKeys.all });
        }}
        messages={{ deleted: 'Terme supprimé', failed: 'Le terme n’a pas pu être supprimé.' }}
      />
    </RowMenu>
  );
}
