import { isIPv6 } from 'node:net';

/**
 * The client IP from the header the reverse proxy sets (`CLIENT_IP_HEADER`), or null. Takes the
 * first entry of a "client, proxy…" list.
 */
export function clientIpFrom(header: string | null | undefined) {
  return header?.split(',')[0]?.trim() || null;
}

/**
 * What an address is counted under: an IPv4 address itself, also when written as IPv6, and the /64
 * network of an IPv6 one, which a single client usually holds whole.
 */
export function networkOf(address: string) {
  if (!isIPv6(address)) {
    return address;
  }

  const canonical = new URL(`http://[${address.split('%')[0]}]`).hostname.slice(1, -1);

  if (canonical.startsWith('::ffff:')) {
    return canonical;
  }

  const [head = '', tail] = canonical.split('::');
  const start = head.split(':').filter(Boolean);
  const end = tail?.split(':').filter(Boolean) ?? [];
  const zeros = Array.from({ length: 8 - start.length - end.length }, () => '0');

  return `${[...start, ...zeros, ...end].slice(0, 4).join(':')}::/64`;
}
