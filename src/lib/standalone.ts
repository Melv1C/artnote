/**
 * Whether ArtNote runs as the app installed on the home screen (the manifest's
 * `"display": "standalone"`), not in a browser tab.
 */
export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
