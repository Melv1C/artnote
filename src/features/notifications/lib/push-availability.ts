// Whether a reader can subscribe this device to notifications.

import type { InstallPlatform } from '@/features/install/lib/install-prompt';

export type PushAvailability = 'available' | 'install-first' | 'blocked' | 'unsupported';

export function pushAvailability({
  platform,
  installed,
  supported,
  permission,
}: {
  /** From `installPlatform` */
  platform: InstallPlatform | null;
  /** Opened from the home screen */
  installed: boolean;
  /** The browser has a service worker, the Push API and notifications */
  supported: boolean;
  permission: NotificationPermission;
}) {
  // iOS delivers Web Push only to an app on the home screen
  if (platform === 'ios' && !installed) return 'install-first' as const;
  if (!supported) return 'unsupported' as const;
  return permission === 'denied' ? ('blocked' as const) : ('available' as const);
}
