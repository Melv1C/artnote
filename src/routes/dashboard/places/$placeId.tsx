import { createFileRoute } from '@tanstack/react-router';

import { FormPage } from '@/components/layout/form-page';
import { fetchPlace } from '@/features/places/actions/place-queries';
import { PlaceForm } from '@/features/places/components/place-form';
import { pageTitle } from '@/lib/site';

export const Route = createFileRoute('/dashboard/places/$placeId')({
  loader: async ({ params }) => fetchPlace({ data: params.placeId }),
  head: () => ({ meta: [{ title: pageTitle('Modifier le lieu') }] }),
  component: EditPlacePage,
});

function EditPlacePage() {
  const place = Route.useLoaderData();

  return (
    <FormPage title={place.name} description="Modifier le lieu">
      <PlaceForm place={place} />
    </FormPage>
  );
}
