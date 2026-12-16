import type { FeatureCollection, Point } from 'geojson';

/** What the map needs of a place: where it is and how many published notices it has. */
export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
  noticeCount: number;
}

/** The padding and maximum zoom of the opening view, so a single place doesn't open at street level. */
export const MAP_FIT = { padding: 64, maxZoom: 12 } as const;

/** How many of a place's published notices its details list; the rest are behind a link. */
export const MAP_NOTICES_SHOWN = 3;

/** "Voir les N notices" when a place has more notices than its details list, else null. */
export function moreNoticesLabel(count: number) {
  return count > MAP_NOTICES_SHOWN ? `Voir les ${count} notices` : null;
}

/** The places as the GeoJSON source MapLibre clusters. */
export function placesToGeoJSON(places: MapPoint[]) {
  return {
    type: 'FeatureCollection',
    features: places.map(place => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [place.longitude, place.latitude] },
      properties: { placeId: place.id, noticeCount: place.noticeCount },
    })),
  } satisfies FeatureCollection<Point, { placeId: string; noticeCount: number }>;
}

/** The smallest box holding every place, as `[[west, south], [east, north]]`; null without places. */
export function placesBounds(places: Pick<MapPoint, 'latitude' | 'longitude'>[]) {
  if (places.length === 0) {
    return null;
  }

  const longitudes = places.map(place => place.longitude);
  const latitudes = places.map(place => place.latitude);

  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ] satisfies [[number, number], [number, number]];
}
