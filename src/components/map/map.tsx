import type { MapOptions, Map as MapLibreMap } from 'maplibre-gl';
import { useTheme } from 'next-themes';
import { type ReactNode, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { MAPLIBRE_FRENCH_LOCALE, withFrenchLabels } from '@/lib/map-french';
import { cn } from '@/lib/utils';

import { loadMapLibre, type MapLibreModule } from './load-maplibre';
import { MapContext } from './use-map';

import 'maplibre-gl/dist/maplibre-gl.css';

const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/fiord',
};

type MapProps = {
  children?: ReactNode;
  className?: string;
} & Omit<MapOptions, 'container' | 'style'>;

/**
 * A MapLibre map on OpenFreeMap's tiles, light or dark with the app theme, labelled in French.
 * The MapLibre options (`center`, `zoom`, `bounds`…) apply when the map is created. Started from
 * mapcn (https://mapcn.dev) and trimmed to what the places map and the position picker use.
 */
export function Map({ children, className, ...props }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapLib, setMapLib] = useState<MapLibreModule | null>(null);
  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const { resolvedTheme } = useTheme();
  const style = resolvedTheme === 'dark' ? MAP_STYLES.dark : MAP_STYLES.light;
  const [shownStyle, setShownStyle] = useState(style);
  const currentStyleRef = useRef<string | null>(null);

  // WARNING: report the style as not loaded before it is replaced, so children take their layers off the old one
  if (shownStyle !== style) {
    setShownStyle(style);

    setIsStyleLoaded(false);
  }

  const createMap = useEffectEvent((lib: MapLibreModule, container: HTMLDivElement) => {
    currentStyleRef.current = style;

    return new lib.Map({
      container,
      style,
      renderWorldCopies: false,
      // WARNING: OpenFreeMap's and OpenStreetMap's credits must stay visible
      attributionControl: { compact: false },
      locale: MAPLIBRE_FRENCH_LOCALE,
      transformStyle: (_previous, next) => withFrenchLabels(next),
      ...props,
    });
  });

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;

    const openMap = async () => {
      try {
        const lib = await loadMapLibre();

        if (cancelled || !containerRef.current) {
          return;
        }

        const instance = createMap(lib, containerRef.current);

        map = instance;

        instance.on('load', () => setIsLoaded(true));

        instance.on('style.load', () => setIsStyleLoaded(true));

        setMapLib(lib);

        setMapInstance(instance);
      } catch (error) {
        if (cancelled) {
          return;
        }

        // WARNING: throw while rendering, the only place an error boundary catches it
        setMapInstance(() => {
          throw error;
        });
      }
    };

    void openMap();

    return () => {
      cancelled = true;

      if (!map) {
        return;
      }

      map.remove();

      setIsLoaded(false);

      setIsStyleLoaded(false);

      setMapInstance(null);
    };
  }, []);

  useEffect(() => {
    if (!mapInstance || currentStyleRef.current === style) {
      return;
    }

    currentStyleRef.current = style;

    // WARNING: a diffed style never fires `style.load`, so the map would stay not loaded
    mapInstance.setStyle(style, { diff: false });
  }, [mapInstance, style]);

  const contextValue = useMemo(
    () => ({ map: mapInstance, mapLib, isLoaded: isLoaded && isStyleLoaded }),
    [mapInstance, mapLib, isLoaded, isStyleLoaded],
  );

  return (
    <MapContext.Provider value={contextValue}>
      <div ref={containerRef} className={cn('relative size-full', className)}>
        {!isLoaded && <MapLoader />}
        {mapInstance && children}
      </div>
    </MapContext.Provider>
  );
}

function MapLoader() {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/50">
      <div className="flex gap-1">
        <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/60" />
        <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/60 animation-delay-150" />
        <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/60 animation-delay-300" />
      </div>
    </div>
  );
}
