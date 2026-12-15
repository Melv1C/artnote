/** Every key ArtNote keeps in the browser's localStorage. */
type StorageKey =
  | 'artnote:seen-notices'
  | 'artnote:install-dismissed-at'
  | 'artnote:notifications-invitation-dismissed';

/** The stored value, or null when there is none or storage is blocked (private browsing, the server). */
export function readStorage(key: StorageKey): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Stores the value; with storage blocked, the caller's memory copy lasts until the page reloads. */
export function writeStorage(key: StorageKey, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked storage: nothing to keep it in
  }
}
