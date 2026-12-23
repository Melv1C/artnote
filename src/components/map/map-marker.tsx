import type { Marker, MarkerOptions } from 'maplibre-gl';
import { createContext, type ReactNode, useContext, useEffect, useEffectEvent } from 'react';
import { createPortal } from 'react-dom';

import { useConstant } from '@/hooks/use-constant';
import { cn } from '@/lib/utils';

import { useMap, useMapLib } from './use-map';

const MarkerContext = createContext<Marker | null>(null);

type MapMarkerProps = {
  longitude: number;
  latitude: number;
  /** The marker's look, as a `MarkerContent`. */
  children: ReactNode;
  /** Called when the writer drops a draggable marker. */
  onDragEnd?: (lngLat: { lng: number; lat: number }) => void;
} & Omit<MarkerOptions, 'element'>;

/** A MapLibre marker; its options other than the position and `draggable` apply once, on creation. */
export function MapMarker({
  longitude,
  latitude,
  children,
  onDragEnd,
  draggable = false,
  ...markerOptions
}: MapMarkerProps) {
  const { map } = useMap();
  const mapLib = useMapLib();

  const marker = useConstant(() =>
    new mapLib.Marker({
      ...markerOptions,
      element: document.createElement('div'),
      draggable,
    }).setLngLat([longitude, latitude]),
  );

  const handleDragEnd = useEffectEvent(() => {
    const { lng, lat } = marker.getLngLat();

    onDragEnd?.({ lng, lat });
  });

  useEffect(() => {
    if (!map) {
      return;
    }

    const onMarkerDragEnd = () => handleDragEnd();

    marker.on('dragend', onMarkerDragEnd);

    marker.addTo(map);

    return () => {
      marker.off('dragend', onMarkerDragEnd);

      marker.remove();
    };
  }, [map, marker]);

  useEffect(() => {
    const current = marker.getLngLat();

    if (current.lng !== longitude || current.lat !== latitude) {
      marker.setLngLat([longitude, latitude]);
    }

    if (marker.isDraggable() !== draggable) {
      marker.setDraggable(draggable);
    }
  }, [marker, longitude, latitude, draggable]);

  return <MarkerContext.Provider value={marker}>{children}</MarkerContext.Provider>;
}

/** What a `MapMarker` shows, rendered into the marker's element. */
export function MarkerContent({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const marker = useContext(MarkerContext);

  if (!marker) {
    throw new Error('MarkerContent must be used within MapMarker');
  }

  return createPortal(
    <div className={cn('relative cursor-pointer', className)}>{children}</div>,
    marker.getElement(),
  );
}
