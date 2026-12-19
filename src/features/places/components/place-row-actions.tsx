import { useQueryClient } from '@tanstack/react-query';

import { DeleteMenuItem, EditMenuItem, RowMenu } from '@/components/data-table/row-actions';
import { deletePlace } from '@/features/places/actions/place-mutations';
import { placeKeys } from '@/features/places/hooks/use-places';
import { contentUsage } from '@/lib/text/content-usage';
import { isPlural } from '@/lib/text/plural';
import type { PlaceWithRelations } from '@/schemas/place/place';

export function PlaceRowActions({ place }: { place: PlaceWithRelations }) {
  const queryClient = useQueryClient();

  return (
    <RowMenu>
      <EditMenuItem link={{ to: '/dashboard/places/$placeId', params: { placeId: place.id } }} />
      <DeleteMenuItem
        title={`Supprimer ${place.name} ?`}
        consequence={`Ce lieu conserve ${contentUsage(place.noticeCount, place.exhibitionItemCount)}, qui ${isPlural(place.noticeCount + place.exhibitionItemCount) ? 'n’auront' : 'n’aura'} plus de lieu.`}
        onDelete={async () => {
          await deletePlace({ data: place.id });

          await queryClient.invalidateQueries({ queryKey: placeKeys.all });
        }}
        messages={{ deleted: 'Lieu supprimé', failed: 'Le lieu n’a pas pu être supprimé.' }}
      />
    </RowMenu>
  );
}
