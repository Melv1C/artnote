import { describe, expect, it } from 'vite-plus/test';
import { pushAvailability } from './push-availability';

const BROWSER = {
  platform: null,
  installed: false,
  supported: true,
  permission: 'default',
} as const;

describe('pushAvailability', () => {
  it('offers to subscribe where the browser can receive notifications', () => {
    expect(pushAvailability(BROWSER)).toBe('available');
    expect(pushAvailability({ ...BROWSER, permission: 'granted' })).toBe('available');
  });

  it('offers nothing where the browser has no Push API', () => {
    expect(pushAvailability({ ...BROWSER, supported: false })).toBe('unsupported');
  });

  it('asks an iPhone reader to install ArtNote first, even without the Push API', () => {
    expect(pushAvailability({ ...BROWSER, platform: 'ios', supported: false })).toBe(
      'install-first',
    );
  });

  it('offers to subscribe on an iPhone once ArtNote runs from the home screen', () => {
    expect(pushAvailability({ ...BROWSER, platform: 'ios', installed: true })).toBe('available');
  });

  it('says notifications are blocked when the reader denied them', () => {
    expect(pushAvailability({ ...BROWSER, permission: 'denied' })).toBe('blocked');

    expect(
      pushAvailability({ ...BROWSER, platform: 'ios', installed: true, permission: 'denied' }),
    ).toBe('blocked');
  });
});
