import { Link } from '@tanstack/react-router';

import type { PagedColumnDef } from '@/components/data-table/paged-table';
import { Badge } from '@/components/ui/badge';
import { artistFullName } from '@/features/artists/lib/artist-name';
import { formatShortDate } from '@/lib/text/format';
import { plural } from '@/lib/text/plural';
import type { ArtistWithRelations } from '@/schemas/artist/artist';

import { ArtistRowActions } from './artist-row-actions';

export const columns: PagedColumnDef<ArtistWithRelations>[] = [
  {
    id: 'name',
    header: 'Nom',
    meta: { layout: { wrap: true } },
    cell: ({ row }) => (
      <div>
        <Link
          to="/dashboard/artists/$artistId"
          params={{ artistId: row.original.id }}
          className="font-medium hover:underline"
        >
          {artistFullName(row.original)}
        </Link>
        <p className="text-xs text-muted-foreground @3xl:hidden">
          {(row.original.birthDate || row.original.deathDate) && (
            <span className="@2xl:hidden">
              {row.original.birthDate ?? '?'} – {row.original.deathDate ?? '?'} ·{' '}
            </span>
          )}
          {plural(row.original.artworks.length, 'œuvre')}
        </p>
      </div>
    ),
  },
  {
    id: 'birthDate',
    header: 'Date de naissance',
    meta: { layout: { from: '2xl' } },
    cell: ({ row }) => row.original.birthDate ?? '—',
  },
  {
    id: 'deathDate',
    header: 'Date de décès',
    meta: { layout: { from: '2xl' } },
    cell: ({ row }) => row.original.deathDate ?? '—',
  },
  {
    id: 'artworks',
    header: 'Œuvres',
    meta: { layout: { from: '3xl', wrap: true } },
    cell: ({ row }) => {
      const { artworks } = row.original;

      return (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">{plural(artworks.length, 'œuvre')}</span>
          {artworks.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {artworks.slice(0, 3).map(artwork => (
                <Badge key={artwork.artwork.id} variant="outline">
                  {artwork.artwork.title}
                </Badge>
              ))}
              {artworks.length > 3 && <Badge variant="outline">+{artworks.length - 3}</Badge>}
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: 'createdAt',
    header: 'Créé le',
    meta: { layout: { from: '4xl' } },
    cell: ({ row }) => formatShortDate(row.original.createdAt),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    meta: { layout: { actions: true } },
    cell: ({ row }) => <ArtistRowActions artist={row.original} />,
  },
];
