import { useRouterState } from '@tanstack/react-router';
import { useEffect } from 'react';

import { measuredPagePath } from '@/features/analytics/lib/umami';

import { trackEvent } from './track-event';

/**
 * Sends one Umami page view for each page the reader opens, unless one of its routes declares
 * `measured: false` (`measuredPagePath`). The tracker's own automatic page views are off. It
 * follows pushState navigation for the referrer, but not back and forward, so the URL is set from
 * the router's path and its `utm_*` parameters.
 */
export function useUmamiPageViews() {
  const path = useRouterState({ select: measuredPagePath });

  useEffect(() => {
    if (!path) {
      return;
    }

    return trackEvent({ url: new URL(path, globalThis.location.origin).href });
  }, [path]);
}
