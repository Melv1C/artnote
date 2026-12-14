import { trackEvent } from '@/features/analytics/hooks/track-event';
import { isStandalone } from '@/lib/standalone';
import { useSyncExternalStore } from 'react';
import {
  installPlatform,
  installPromptView,
  type InstallPlatform,
  type InstallPromptView,
} from '../lib/install-prompt';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

interface InstallState {
  platform: InstallPlatform | null;
  view: InstallPromptView | null;
}

const DISMISSED_AT_KEY = 'artnote:install-dismissed-at';
const SERVER_STATE: InstallState = { platform: null, view: null };

let installEvent: BeforeInstallPromptEvent | null = null;
let installed = false;
/** Kept in memory too: without storage, a dismissal lasts until the page reloads */
let dismissedAt: number | null | undefined;
let state: InstallState | undefined;
const listeners = new Set<() => void>();

function readDismissedAt() {
  try {
    const value = Number(localStorage.getItem(DISMISSED_AT_KEY));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeDismissedAt(value: number) {
  dismissedAt = value;
  try {
    localStorage.setItem(DISMISSED_AT_KEY, String(value));
  } catch {
    // Private browsing or blocked storage: the memory copy is enough for this visit
  }
}

function getState(): InstallState {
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
  state = undefined;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

type InstallPromptEvent = 'install_prompt_opened' | 'install_prompt_dismissed' | 'app_installed';

/** An install prompt event, with the install flow the reader was offered. */
function track(name: InstallPromptEvent, platform: InstallPlatform | null) {
  if (platform) trackEvent({ name, data: { platform } });
}

// Listened to as the bundle loads: the browser can fire them before React hydrates the page
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', event => {
    // Keep the browser's own banner away: the strip offers the dialog instead
    event.preventDefault();
    installEvent = event as BeforeInstallPromptEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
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
    /** The reader opened the sheet, from the strip, the notifications invitation or the bell */
    opened: () => track('install_prompt_opened', platform),
    /** Hides the strip for 30 days; the home page shows the card meanwhile */
    dismiss: () => {
      track('install_prompt_dismissed', platform);
      writeDismissedAt(Date.now());
      changed();
    },
    /** Opens the browser's install dialog; the event serves once */
    install: () => {
      void installEvent?.prompt();
      installEvent = null;
      changed();
    },
  };
}
