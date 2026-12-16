/**
 * The storage key of an image this app uploaded under `publicUrl` with a key starting with
 * `prefix`, or null for any other URL, so that an external image is never deleted.
 */
export function imageKey(url: string | null | undefined, publicUrl: string, prefix: string) {
  const key = url?.startsWith(`${publicUrl}/`) === true ? url.slice(publicUrl.length + 1) : null;

  return key && /^[\w-]+\/[\w-]+\.\w+$/u.test(key) && key.startsWith(prefix) ? key : null;
}
