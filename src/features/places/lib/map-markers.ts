import type { Geometry } from 'geojson';

import type { MapPoint } from './place-map';

/** A marker the map shows: one place, or a group of nearby places when zoomed out. */
export type MapMarker = {
  key: string;
  noticeCount: number;
  longitude: number;
  latitude: number;
} & ({ kind: 'place'; placeId: string } | { kind: 'cluster'; clusterId: number });

/**
 * What MapLibre adds up when it groups places: a group's `noticeCount` is the total of its
 * places' notices, not its number of places.
 */
export const NOTICE_COUNT_CLUSTER_PROPERTIES = {
  noticeCount: ['+', ['get', 'noticeCount']],
} as const;

interface SourceFeature {
  geometry: Geometry;
  properties: Record<string, unknown> | null;
}

/**
 * The markers to draw from the features MapLibre's clustered source holds at the current zoom.
 * A feature that spans several tiles comes back once per tile: it gets one marker.
 */
export function mapMarkers(features: SourceFeature[]) {
  const markers = new Map<string, MapMarker>();

  for (const { geometry, properties } of features) {
    if (geometry.type === 'Point' && properties) {
      const [longitude, latitude] = geometry.coordinates;
      const noticeCount = Number(properties.noticeCount);

      const marker: MapMarker =
        properties.cluster === true
          ? {
              key: `cluster-${String(properties.cluster_id)}`,
              kind: 'cluster',
              clusterId: Number(properties.cluster_id),
              noticeCount,
              longitude,
              latitude,
            }
          : {
              key: `place-${String(properties.placeId)}`,
              kind: 'place',
              placeId: String(properties.placeId),
              noticeCount,
              longitude,
              latitude,
            };

      if (!markers.has(marker.key)) {
        markers.set(marker.key, marker);
      }
    }
  }

  return [...markers.values()];
}

/**
 * Whether zooming out has merged a place into a group: it lies in view, where the map has drawn
 * its markers, but none of them is its own. Out of view, the map holds no marker to tell.
 */
export function hiddenInGroup(
  place: Pick<MapPoint, 'id' | 'latitude' | 'longitude'>,
  markers: MapMarker[],
  [[west, south], [east, north]]: [[number, number], [number, number]],
) {
  const inView =
    place.longitude >= west &&
    place.longitude <= east &&
    place.latitude >= south &&
    place.latitude <= north;

  return (
    inView &&
    markers.length > 0 &&
    !markers.some(marker => marker.kind === 'place' && marker.placeId === place.id)
  );
}
