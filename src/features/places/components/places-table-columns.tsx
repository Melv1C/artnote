import { Link } from '@tanstack/react-router';

import type { PagedColumnDef } from '@/components/data-table/paged-table';
import { Badge } from '@/components/ui/badge';
import { placeLocality } from '@/features/places/lib/place-display';
import { PLACE_TYPE_LABELS } from '@/features/places/lib/place-types';
import { formatShortDate } from '@/lib/text/format';
import { plural } from '@/lib/text/plural';
import type { PlaceWithRelations } from '@/schemas/place/place';

import { PlaceRowActions } from './place-row-actions';

export const columns: PagedColumnDef<PlaceWithRelations>[] = [
  {
    id: 'name',
    header: 'Nom',
    meta: { layout: { wrap: true } },
    cell: ({ row }) => (
      <div>
        <Link
          to="/dashboard/places/$placeId"
          params={{ placeId: row.original.id }}
          className="font-medium hover:underline"
        >
          {row.original.name}
        </Link>
        <p className="text-xs text-muted-foreground @3xl:hidden">
          {[
            PLACE_TYPE_LABELS[row.original.type],
            placeLocality(row.original),
            plural(row.original.noticeCount, 'œuvre'),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
    ),
  },
  {
    id: 'type',
    header: 'Type',
    meta: { layout: { from: '3xl' } },
    cell: ({ row }) => <Badge variant="outline">{PLACE_TYPE_LABELS[row.original.type]}</Badge>,
  },
  {
    id: 'city',
    header: 'Ville',
    meta: { layout: { from: '3xl' } },
    cell: ({ row }) => (
      <>
        <span className="@4xl:hidden">{placeLocality(row.original) || '—'}</span>
        <span className="hidden @4xl:inline">{row.original.city || '—'}</span>
      </>
    ),
  },
  {
    id: 'country',
    header: 'Pays',
    meta: { layout: { from: '4xl' } },
    cell: ({ row }) => row.original.country || '—',
  },
  {
    id: 'artworks',
    header: 'Œuvres',
    meta: { layout: { from: '3xl' } },
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {plural(row.original.noticeCount, 'œuvre')}
      </span>
    ),
  },
  {
    id: 'createdAt',
    header: 'Créé le',
    meta: { layout: { from: '5xl' } },
    cell: ({ row }) => formatShortDate(row.original.createdAt),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    meta: { layout: { actions: true } },
    cell: ({ row }) => <PlaceRowActions place={row.original} />,
  },
];
