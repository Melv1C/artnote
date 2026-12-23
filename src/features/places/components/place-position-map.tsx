import { MapPin } from 'lucide-react';
import type { MapMouseEvent } from 'maplibre-gl';
import { useEffect } from 'react';

import { Map } from '@/components/map/map';
import { MapMarker, MarkerContent } from '@/components/map/map-marker';
import { useMap } from '@/components/map/use-map';
import {
  BELGIUM_VIEW,
  POSITION_ZOOM,
  type PlacePosition,
} from '@/features/places/lib/place-position';
import { cn } from '@/lib/utils';

interface PlacePositionMapProps {
  /** The position the latitude and longitude fields hold, or null when they hold none. */
  position: PlacePosition | null;
  /** Called when the writer drags the marker or clicks the map. */
  onChange: (position: PlacePosition) => void;
  /** A position to fly to and zoom in on, such as an address search result; each new one moves the map. */
  focus?: PlacePosition | null;
  /** The map's size and shape, the same as its placeholder's */
  className: string;
}

const PIN_HEIGHT = 32;
const EDGE = 16;
const FOLLOW_ZOOM = 10;

/**
 * The map of the place form: one marker on the place's position, which the writer drags (or
 * clicks the map) to move. Without a position it opens on Belgium and shows no marker until the
 * writer clicks. Loaded on demand and in the browser only (`place-form.tsx`), as MapLibre is.
 */
export function PlacePositionMap({ position, onChange, focus, className }: PlacePositionMapProps) {
  return (
    <Map
      className={cn('overflow-hidden', className)}
      {...(position
        ? { center: [position.longitude, position.latitude], zoom: POSITION_ZOOM }
        : BELGIUM_VIEW)}
    >
      <ClickToPlace onChange={onChange} />
      <FollowPosition position={position} />
      <FlyToFocus focus={focus} />
      {position && (
        <MapMarker
          draggable
          anchor="bottom"
          longitude={position.longitude}
          latitude={position.latitude}
          onDragEnd={({ lng, lat }) => onChange({ latitude: lat, longitude: lng })}
        >
          <MarkerContent className="cursor-grab active:cursor-grabbing">
            <MapPin
              aria-hidden
              size={PIN_HEIGHT}
              className="fill-primary stroke-primary-foreground drop-shadow-md"
            />
          </MarkerContent>
        </MapMarker>
      )}
    </Map>
  );
}

function ClickToPlace({ onChange }: Pick<PlacePositionMapProps, 'onChange'>) {
  const { map } = useMap();

  useEffect(() => {
    if (!map) {
      return;
    }

    const handleClick = ({ lngLat, originalEvent }: MapMouseEvent) => {
      if (
        originalEvent.target instanceof Element &&
        originalEvent.target.closest('.maplibregl-marker')
      ) {
        return;
      }

      onChange({ latitude: lngLat.lat, longitude: lngLat.lng });
    };

    map.on('click', handleClick);

    return () => {
      map.off('click', handleClick);
    };
  }, [map, onChange]);

  return null;
}

function FollowPosition({ position }: Pick<PlacePositionMapProps, 'position'>) {
  const { map } = useMap();
  const latitude = position?.latitude;
  const longitude = position?.longitude;

  useEffect(() => {
    if (!map || latitude === undefined || longitude === undefined) {
      return;
    }

    const { x, y } = map.project([longitude, latitude]);
    const { clientWidth: width, clientHeight: height } = map.getContainer();

    if (x >= EDGE && x <= width - EDGE && y >= PIN_HEIGHT + EDGE && y <= height - EDGE) {
      return;
    }

    map.easeTo({ center: [longitude, latitude], zoom: Math.max(map.getZoom(), FOLLOW_ZOOM) });
  }, [map, latitude, longitude]);

  return null;
}

function FlyToFocus({ focus }: Pick<PlacePositionMapProps, 'focus'>) {
  const { map } = useMap();

  useEffect(() => {
    if (!map || !focus) {
      return;
    }

    map.flyTo({ center: [focus.longitude, focus.latitude], zoom: POSITION_ZOOM });
  }, [map, focus]);

  return null;
}
