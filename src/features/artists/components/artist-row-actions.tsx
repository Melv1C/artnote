import { useQueryClient } from '@tanstack/react-query';

import { DeleteMenuItem, EditMenuItem, RowMenu } from '@/components/data-table/row-actions';
import { deleteArtist } from '@/features/artists/actions/artist-mutations';
import { artistKeys } from '@/features/artists/hooks/use-artists';
import { artistFullName } from '@/features/artists/lib/artist-name';
import { contentUsage } from '@/lib/text/content-usage';
import { isPlural } from '@/lib/text/plural';
import type { ArtistWithRelations } from '@/schemas/artist/artist';

export function ArtistRowActions({ artist }: { artist: ArtistWithRelations }) {
  const queryClient = useQueryClient();

  return (
    <RowMenu>
      <EditMenuItem
        link={{ to: '/dashboard/artists/$artistId', params: { artistId: artist.id } }}
      />
      <DeleteMenuItem
        title={`Supprimer ${artistFullName(artist)} ?`}
        consequence={`Cet artiste est crédité dans ${contentUsage(artist.artworks.length, artist.exhibitionItemCount)}, qui ${isPlural(artist.artworks.length + artist.exhibitionItemCount) ? 'perdront' : 'perdra'} ce crédit.`}
        onDelete={async () => {
          await deleteArtist({ data: artist.id });

          await queryClient.invalidateQueries({ queryKey: artistKeys.all });
        }}
        messages={{ deleted: 'Artiste supprimé', failed: 'L’artiste n’a pas pu être supprimé.' }}
      />
    </RowMenu>
  );
}
