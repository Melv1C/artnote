import { Link, useRouter } from '@tanstack/react-router';

import { DeleteMenuItem, EditMenuItem, RowMenu } from '@/components/data-table/row-actions';
import { Badge } from '@/components/ui/badge';
import { deleteExhibition } from '@/features/exhibitions/actions/exhibition-mutations';
import { EXHIBITION_STATUS_LABEL } from '@/features/exhibitions/lib/exhibition-status';
import type { OwnExhibitionSummary } from '@/schemas/exhibition/exhibition';

/** The writer's exhibitions, each with its status. */
export function ExhibitionsList({ exhibitions }: { exhibitions: OwnExhibitionSummary[] }) {
  if (exhibitions.length === 0) {
    return <p className="text-muted-foreground">Aucune exposition créée.</p>;
  }

  return (
    <ul aria-label="Mes expositions" className="divide-y rounded-xl border bg-card">
      {exhibitions.map(exhibition => (
        <li key={exhibition.id} className="flex items-center justify-between gap-4 p-4">
          <Link
            to="/dashboard/expositions/$exhibitionId"
            params={{ exhibitionId: exhibition.id }}
            className="font-medium hover:underline"
          >
            {exhibition.title}
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{EXHIBITION_STATUS_LABEL[exhibition.status]}</Badge>
            <ExhibitionMenu exhibition={exhibition} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function ExhibitionMenu({ exhibition: { id, title } }: { exhibition: OwnExhibitionSummary }) {
  const router = useRouter();

  return (
    <RowMenu>
      <EditMenuItem
        link={{ to: '/dashboard/expositions/$exhibitionId', params: { exhibitionId: id } }}
      />
      <DeleteMenuItem
        title={`Supprimer « ${title} » ?`}
        consequence="L’exposition et ses textes seront supprimés. Les notices et les lieux liés restent."
        confirmLabel="Supprimer l’exposition"
        onDelete={async () => {
          await deleteExhibition({ data: id });

          await router.invalidate();
        }}
        messages={{
          deleted: 'Exposition supprimée',
          failed: 'L’exposition n’a pas pu être supprimée.',
        }}
      />
    </RowMenu>
  );
}
