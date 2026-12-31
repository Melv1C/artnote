import type { MapOptions, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { useTheme } from 'next-themes';
import { type ReactNode, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { MAPLIBRE_FRENCH_LOCALE, withFrenchLabels } from '@/lib/map-french';
import { cn } from '@/lib/utils';
import { z } from '@/lib/zod';

import { loadMapLibre, type MapLibreModule } from './load-maplibre';
import { MapContext } from './use-map';

import 'maplibre-gl/dist/maplibre-gl.css';

const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/fiord',
};

const LOAD_TIMEOUT_MS = 10_000;

type MapProps = {
  children?: ReactNode;
  className?: string;
} & Omit<MapOptions, 'container' | 'style'>;

/**
 * A MapLibre map on OpenFreeMap's tiles, light or dark with the app theme, labelled in French.
 * The MapLibre options (`center`, `zoom`, `bounds`…) apply when the map is created. Started from
 * mapcn (https://mapcn.dev) and trimmed to what the places map and the position picker use.
 * Throws to the error boundary around it when its first style fails or takes over 10 seconds.
 */
export function Map({ children, className, ...props }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapLib, setMapLib] = useState<MapLibreModule | null>(null);
  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const { resolvedTheme } = useTheme();
  const style = resolvedTheme === 'dark' ? MAP_STYLES.dark : MAP_STYLES.light;
  const [nextStyle, setNextStyle] = useState<StyleSpecification | null>(null);
  const currentStyleRef = useRef<string | null>(null);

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
    let hasStyle = false;

    // WARNING: throw while rendering, the only place an error boundary catches it
    const fail = (error: unknown) =>
      setMapInstance(() => {
        throw error;
      });

    const openMap = async () => {
      try {
        const lib = await loadMapLibre();

        if (cancelled || !containerRef.current) {
          return;
        }

        const instance = createMap(lib, containerRef.current);

        map = instance;

        const loadTimer = setTimeout(() => {
          if (hasStyle) {
            setIsLoaded(true);
          } else {
            fail(new Error('OpenFreeMap did not answer in time'));
          }
        }, LOAD_TIMEOUT_MS);

        instance.on('load', () => {
          clearTimeout(loadTimer);

          setIsLoaded(true);
        });

        instance.on('remove', () => clearTimeout(loadTimer));

        instance.on('style.load', () => {
          hasStyle = true;

          setIsStyleLoaded(true);
        });

        instance.on('error', ({ error }) => {
          if (hasStyle) {
            console.error('The map reported an error:', error);
          } else {
            fail(error);
          }
        });

        setMapLib(lib);

        setMapInstance(instance);
      } catch (error) {
        if (!cancelled) {
          fail(error);
        }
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

    const request = new AbortController();

    const changeStyle = async () => {
      try {
        const next = await fetchStyle(style, request.signal);

        currentStyleRef.current = style;

        // WARNING: report the style as not loaded before it is replaced, so children take their layers off the old one
        setIsStyleLoaded(false);

        setNextStyle(next);
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('Changing the map style failed:', error);
        }
      }
    };

    void changeStyle();

    return () => request.abort();
  }, [mapInstance, style]);

  useEffect(() => {
    if (nextStyle) {
      // WARNING: a diffed style never fires `style.load`, so the map would stay not loaded
      mapInstance?.setStyle(nextStyle, { diff: false });
    }
  }, [mapInstance, nextStyle]);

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

// WARNING: MapLibre drops the shown style before it fetches the next: fetch it first, to keep the map if it fails
async function fetchStyle(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`OpenFreeMap answered ${response.status}`);
  }

  return z.custom<StyleSpecification>().parse(await response.json());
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
