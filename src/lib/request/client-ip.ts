/**
 * The client IP from the header the reverse proxy sets (`CLIENT_IP_HEADER`), or null. Takes the
 * first entry of a "client, proxy…" list.
 */
export function clientIpFrom(header: string | null | undefined) {
  return header?.split(',')[0]?.trim() || null;
}
