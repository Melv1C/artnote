import { useSyncExternalStore } from 'react';

const MOBILE_QUERY = '(width < 48rem)';

function subscribe(onChange: () => void) {
  const mql = globalThis.matchMedia(MOBILE_QUERY);

  mql.addEventListener('change', onChange);

  return () => mql.removeEventListener('change', onChange);
}

/** Whether the screen is phone-sized; false on the server and during hydration. */
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => globalThis.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
}
