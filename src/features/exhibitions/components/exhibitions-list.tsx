import { Link } from '@tanstack/react-router';

import { Badge } from '@/components/ui/badge';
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
          <Badge variant="outline">{EXHIBITION_STATUS_LABEL[exhibition.status]}</Badge>
        </li>
      ))}
    </ul>
  );
}
