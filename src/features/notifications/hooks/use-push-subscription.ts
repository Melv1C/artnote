import { isStandalone } from '@/components/pull-to-refresh';
import { useInstallPrompt } from '@/features/install/hooks/use-install-prompt';
import { withUmami } from '@/features/analytics/hooks/use-umami-page-views';
import { PUSH_EVENTS } from '@/features/analytics/lib/umami';
import { runMutation } from '@/lib/run-mutation';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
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

/**
 * Whether this device can receive notifications (`availability`), whether it does, and a toggle.
 * `availability` is null where push is off or before the page has checked; `subscribed` is null
 * until the device can subscribe.
 */
export function usePushSubscription() {
  const { data: publicKey } = useQuery({
    queryKey: ['push-public-key'],
    queryFn: () => getPushPublicKey(),
    staleTime: Infinity,
  });
  const { platform } = useInstallPrompt();
  const [availability, setAvailability] = useState<PushAvailability | null>(null);
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!publicKey) return;
    const next = pushAvailability({
      platform,
      installed: isStandalone(),
      supported: isPushSupported(),
      permission: permission(),
    });
    setAvailability(next);
    if (next !== 'available') return;
    let active = true;
    void currentSubscription().then(subscription => {
      if (active) setSubscribed(subscription !== null);
    });
    return () => {
      active = false;
    };
  }, [publicKey, platform]);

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
    // The reader refused in the browser's prompt
    if (permission() === 'denied') setAvailability('blocked');
    if (!done) return;
    track(subscribed ? PUSH_EVENTS.unsubscribed : PUSH_EVENTS.subscribed);
    setSubscribed(!subscribed);
  }

  return { availability, subscribed, pending, toggle };
}
