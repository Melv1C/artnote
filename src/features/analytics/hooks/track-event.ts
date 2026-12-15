type UmamiPayload = Record<string, unknown> & { url?: string };
type Umami = { track: (payload: (props: UmamiPayload) => UmamiPayload) => unknown };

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
export function trackEvent(payload: UmamiPayload): () => void {
  const run = () => {
    try {
      window.umami?.track(props => ({ ...props, ...payload }));
    } catch (error) {
      console.error(error);
    }
  };
  // The tracker is deferred, so on the first page it may not have run yet; it has once the window
  // has loaded. Past that point, a missing tracker is not coming.
  if (window.umami || document.readyState === 'complete') {
    run();
    return () => {};
  }
  window.addEventListener('load', run, { once: true });
  return () => window.removeEventListener('load', run);
}
