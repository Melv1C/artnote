import { useSyncExternalStore } from 'react';

import { trackEvent } from '@/features/analytics/hooks/track-event';
import {
  installPlatform,
  installPromptView,
  type InstallPlatform,
  type InstallPromptView,
} from '@/features/install/lib/install-prompt';
import { readStorage, writeStorage } from '@/lib/browser-storage';
import { isStandalone } from '@/lib/standalone';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

const isInstallPromptEvent = (event: Event): event is BeforeInstallPromptEvent => 'prompt' in event;

interface InstallState {
  platform: InstallPlatform | null;
  view: InstallPromptView | null;
}

const DISMISSED_AT_KEY = 'artnote:install-dismissed-at';
const SERVER_STATE: InstallState = { platform: null, view: null };

let installEvent: BeforeInstallPromptEvent | null = null;
let installed = false;
let dismissedAt: number | null = null;
let state: InstallState | null = null;
const listeners = new Set<() => void>();

function readDismissedAt() {
  const value = Number(readStorage(DISMISSED_AT_KEY));

  return value > 0 ? value : null;
}

function writeDismissedAt(value: number) {
  dismissedAt = value;

  writeStorage(DISMISSED_AT_KEY, String(value));
}

function getState() {
  if (!state) {
    const platform = installPlatform({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
      canPrompt: installEvent !== null,
    });

    const view = installPromptView({
      platform,
      installed: installed || isStandalone(),
      dismissedAt: (dismissedAt ??= readDismissedAt()),
      now: Date.now(),
    });

    state = { platform, view };
  }

  return state;
}

function changed() {
  state = null;

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

type InstallPromptEvent = 'install_prompt_opened' | 'install_prompt_dismissed' | 'app_installed';

function track(name: InstallPromptEvent, platform: InstallPlatform | null) {
  if (platform) {
    trackEvent({ name, data: { platform } });
  }
}

// WARNING: listen as the bundle loads: the browser can fire these before React hydrates
if (typeof window !== 'undefined') {
  globalThis.addEventListener('beforeinstallprompt', event => {
    if (!isInstallPromptEvent(event)) {
      return;
    }

    event.preventDefault();

    installEvent = event;

    changed();
  });

  globalThis.addEventListener('appinstalled', () => {
    track('app_installed', 'android');

    installed = true;

    changed();
  });
}

/** Whether to offer the reader to install ArtNote, and how; nothing on the server. */
export function useInstallPrompt() {
  const { platform, view } = useSyncExternalStore(subscribe, getState, () => SERVER_STATE);

  return {
    platform,
    view,
    opened: () => track('install_prompt_opened', platform),
    dismiss: () => {
      track('install_prompt_dismissed', platform);

      writeDismissedAt(Date.now());

      changed();
    },
    install: () => {
      void installEvent?.prompt();

      installEvent = null;

      changed();
    },
  };
}
