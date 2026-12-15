type UmamiPayload = Record<string, unknown> & { url?: string };

interface Umami {
  track: (payload: (props: UmamiPayload) => UmamiPayload) => unknown;
}

declare global {
  interface Window {
    umami?: Umami;
  }
}

/**
 * Sends `payload` to Umami, over the tracker's own properties (page, referrer, screen), once the
 * tracker has loaded: a payload without `name` is a page view, one with it an event. Does nothing
 * when the tracker is missing (not configured, or blocked) and never throws: measurement must not
 * break reading. Returns a cleanup that cancels a send still waiting for the script.
 */
export function trackEvent(payload: UmamiPayload) {
  const run = () => {
    try {
      window.umami?.track(props => ({ ...props, ...payload }));
    } catch (error) {
      console.error(error);
    }
  };

  if (window.umami || document.readyState === 'complete') {
    run();

    // oxlint-disable-next-line eslint/no-empty-function
    return () => {};
  }

  window.addEventListener('load', run, { once: true });

  return () => window.removeEventListener('load', run);
}
