// WARNING: MapLibre's worker comes from the app, not unpkg; the file imports nothing, so Vite can emit it alone
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

let maplibre: ReturnType<typeof importMapLibre> | null = null;

async function importMapLibre() {
  try {
    const lib = await import('maplibre-gl');

    if (!lib.getWorkerUrl()) {
      lib.setWorkerUrl(maplibreWorkerUrl);
    }

    return lib;
  } catch (error) {
    maplibre = null;

    throw error;
  }
}

/** MapLibre, loaded once; a failed load is tried again by the next map. */
export async function loadMapLibre() {
  maplibre ??= importMapLibre();

  return maplibre;
}

export type MapLibreModule = Awaited<ReturnType<typeof loadMapLibre>>;
