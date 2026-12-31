import { describe, expect, it } from 'vite-plus/test';

import { clientIpFrom, networkOf } from './client-ip';

describe(clientIpFrom, () => {
  it('takes the first address of the header', () => {
    expect(clientIpFrom('203.0.113.7, 10.0.0.1')).toBe('203.0.113.7');
    expect(clientIpFrom(' 2001:db8::1 ')).toBe('2001:db8::1');
  });

  it('returns null without a usable header', () => {
    expect(clientIpFrom(undefined)).toBeNull();
    expect(clientIpFrom('')).toBeNull();
    expect(clientIpFrom(' , ')).toBeNull();
  });
});

describe(networkOf, () => {
  it('keeps IPv4 addresses apart, also when written as IPv6', () => {
    expect(networkOf('203.0.113.7')).toBe('203.0.113.7');
    expect(networkOf('::ffff:203.0.113.7')).not.toBe(networkOf('::ffff:203.0.113.8'));
  });

  it('gives the addresses of an IPv6 /64 one key, however they are written', () => {
    const network = '2001:db8:0:1::/64';

    expect(networkOf('2001:db8:0:1::1')).toBe(network);
    expect(networkOf('2001:0DB8:0000:0001:ffff:ffff:ffff:ffff')).toBe(network);
    expect(networkOf('2001:db8:0:2::1')).toBe('2001:db8:0:2::/64');
    expect(networkOf('::1')).toBe('0:0:0:0::/64');
  });
});
