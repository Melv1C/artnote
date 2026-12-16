/** `android`: the browser offers its install dialog (Chrome on Android). `ios`: the share sheet's steps. */
export type InstallPlatform = 'android' | 'ios';

export type InstallPromptView = 'strip' | 'card';

const DISMISS_FOR_MS = 30 * 24 * 60 * 60 * 1000;

/** The install flow this browser allows, or null when it allows none ArtNote can explain. */
export function installPlatform({
  userAgent,
  maxTouchPoints,
  canPrompt,
}: {
  userAgent: string;
  maxTouchPoints: number;
  /** Whether the browser fired `beforeinstallprompt` */
  canPrompt: boolean;
}) {
  if (canPrompt) {
    return 'android';
  }

  if (
    /iPhone|iPad|iPod/u.test(userAgent) ||
    (userAgent.includes('Macintosh') && maxTouchPoints > 1)
  ) {
    return 'ios';
  }

  return null;
}

/** The strip, the home page's card while the strip is dismissed, or nothing once installed. */
export function installPromptView({
  platform,
  installed,
  dismissedAt,
  now,
}: {
  platform: InstallPlatform | null;
  /** Opened from the home screen, or just installed */
  installed: boolean;
  dismissedAt: number | null;
  now: number;
}) {
  if (!platform || installed) {
    return null;
  }

  return dismissedAt !== null && now - dismissedAt < DISMISS_FOR_MS ? 'card' : 'strip';
}
