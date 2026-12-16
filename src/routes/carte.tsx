import { createFileRoute } from '@tanstack/react-router';
import { lazy } from 'react';

import { fetchMapPlaces } from '@/features/places/actions/place-queries';
import { MapSlot } from '@/features/places/components/map-slot';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';
import { z } from '@/lib/zod';
import { IdSchema, searchParam } from '@/schemas/common';

const PlacesMap = lazy(async () => {
  const { PlacesMap: component } = await import('@/features/places/components/places-map');

  return { default: component };
});

export const Route = createFileRoute('/carte')({
  validateSearch: z.object({ place: searchParam(IdSchema) }),
  loader: async () => fetchMapPlaces(),
  staticData: { fillsPhoneScreen: true },
  head: () => ({
    meta: pageMeta(
      pageTitle('Carte'),
      'Les lieux où voir les œuvres présentées sur ArtNote, avec leur nombre de notices.',
    ),
  }),
  component: MapPage,
});

function MapPage() {
  const places = Route.useLoaderData();
  const { place } = Route.useSearch();

  return (
    <div className="relative h-map md:h-map-desktop">
      <h1 className="sr-only">Carte des lieux</h1>
      <MapSlot unavailable="La carte ne peut pas s’afficher sur cet appareil." className="h-full">
        <PlacesMap places={places} initialPlaceId={place} />
      </MapSlot>
      {places.length === 0 && (
        <p className="absolute inset-x-4 top-4 mx-auto max-w-sm rounded-md border bg-background p-3 text-center text-sm shadow-sm">
          Aucun lieu à afficher pour le moment.
        </p>
      )}
    </div>
  );
}
