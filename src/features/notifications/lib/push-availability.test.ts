import { describe, expect, it } from 'vite-plus/test';
import { pushAvailability } from './push-availability';

describe('pushAvailability', () => {
  it('offers to subscribe where the browser can receive notifications', () => {
    expect(pushAvailability({ supported: true })).toBe('available');
  });

  it('offers nothing where the browser has no Push API', () => {
    expect(pushAvailability({ supported: false })).toBe('unsupported');
  });
});
