// Whether a reader can subscribe this device to notifications (ADR 0015).

export type PushAvailability = 'available' | 'unsupported';

export function pushAvailability({
  supported,
}: {
  /** The browser has a service worker, the Push API and notifications */
  supported: boolean;
}): PushAvailability {
  return supported ? 'available' : 'unsupported';
}
