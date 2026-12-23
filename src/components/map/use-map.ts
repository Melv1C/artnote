import type { Map as MapLibreMap } from 'maplibre-gl';
import { createContext, useContext } from 'react';

import type { MapLibreModule } from './load-maplibre';

interface MapContextValue {
  map: MapLibreMap | null;
  mapLib: MapLibreModule | null;
  isLoaded: boolean;
}

export const MapContext = createContext<MapContextValue | null>(null);

/** The map around a component, and whether its style has loaded. */
export function useMap() {
  const context = useContext(MapContext);

  if (!context) {
    throw new Error('useMap must be used within a Map component');
  }

  return context;
}

/** The MapLibre module that drew the map around a component. */
export function useMapLib() {
  const { mapLib } = useMap();

  if (!mapLib) {
    throw new Error('useMapLib must be used within a Map component');
  }

  return mapLib;
}
