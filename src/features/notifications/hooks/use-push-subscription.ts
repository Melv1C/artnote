import { isStandalone } from '@/components/pull-to-refresh';
import { useInstallPrompt } from '@/features/install/hooks/use-install-prompt';
import { withUmami } from '@/features/analytics/hooks/use-umami-page-views';
import { PUSH_EVENTS } from '@/features/analytics/lib/umami';
import { runMutation } from '@/lib/run-mutation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  getPushPublicKey,
  subscribeToNotices,
  unsubscribeFromNotices,
} from '../actions/push-subscriptions';
import { pushAvailability, type PushAvailability } from '../lib/push-availability';

const SERVICE_WORKER_URL = '/sw.js';

function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function permission() {
  return 'Notification' in window ? Notification.permission : 'default';
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

function track(name: string) {
  withUmami(umami => umami.track(props => ({ ...props, name })));
}

async function subscribe(publicKey: string) {
  await navigator.serviceWorker.register(SERVICE_WORKER_URL);
  const registration = await navigator.serviceWorker.ready;
  // The browser asks the reader's permission here, the first time
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  const { keys } = subscription.toJSON();
  try {
    await subscribeToNotices({
      data: {
        endpoint: subscription.endpoint,
        keys: { p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' },
      },
    });
  } catch (error) {
    // Not stored: the device must not look subscribed
    await subscription.unsubscribe();
    throw error;
  }
}

async function unsubscribe() {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await unsubscribeFromNotices({ data: { endpoint: subscription.endpoint } });
  await subscription.unsubscribe();
}

const PUSH_KEY = ['push-device'] as const;

/**
 * Whether this device can receive notifications (`availability`), whether it does, and a toggle.
 * Shared by every caller through React Query, so the list's invitation and the header's bell
 * agree. `availability` is null where push is off or before the page has checked; `subscribed`
 * is null until the device can subscribe.
 */
export function usePushSubscription() {
  const queryClient = useQueryClient();
  const { data: publicKey } = useQuery({
    queryKey: ['push-public-key'],
    queryFn: () => getPushPublicKey(),
    staleTime: Infinity,
  });
  const { platform } = useInstallPrompt();
  const { data: device } = useQuery({
    queryKey: [...PUSH_KEY, platform],
    enabled: Boolean(publicKey),
    staleTime: Infinity,
    queryFn: async () => {
      const availability = pushAvailability({
        platform,
        installed: isStandalone(),
        supported: isPushSupported(),
        permission: permission(),
      });
      const subscribed =
        availability === 'available' ? (await currentSubscription()) !== null : null;
      return { availability, subscribed };
    },
  });
  const [pending, setPending] = useState(false);
  const availability: PushAvailability | null = device?.availability ?? null;
  const subscribed = device?.subscribed ?? null;

  async function toggle() {
    if (!publicKey || subscribed === null) return;
    setPending(true);
    const done = subscribed
      ? await runMutation(unsubscribe, {
          success: 'Notifications désactivées sur cet appareil',
          failure: 'Impossible de désactiver les notifications',
        })
      : await runMutation(() => subscribe(publicKey), {
          success: 'Notifications activées sur cet appareil',
          failure: 'Impossible d’activer les notifications',
        });
    setPending(false);
    if (done) track(subscribed ? PUSH_EVENTS.unsubscribed : PUSH_EVENTS.subscribed);
    // Read the device again: subscribed, or blocked if the reader refused in the browser's prompt
    await queryClient.invalidateQueries({ queryKey: PUSH_KEY });
  }

  return { availability, subscribed, pending, toggle };
}
