import { useQueryClient } from '@tanstack/react-query';

import { DeleteMenuItem, EditMenuItem, RowMenu } from '@/components/data-table/row-actions';
import { deleteTerm } from '@/features/terms/actions/term-mutations';
import { termKeys } from '@/features/terms/hooks/use-terms';
import { plural } from '@/lib/text/plural';
import type { TermWithUsage } from '@/schemas/term/term';

export function TermRowActions({ term }: { term: TermWithUsage }) {
  const queryClient = useQueryClient();

  return (
    <RowMenu>
      <EditMenuItem link={{ to: '/dashboard/terms/$termId', params: { termId: term.id } }} />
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
