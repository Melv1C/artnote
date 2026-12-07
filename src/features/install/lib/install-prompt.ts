// When to offer a phone reader to install ArtNote on their home screen.

/** `android`: the browser offers its install dialog (Chrome on Android). `ios`: the share sheet's steps. */
export type InstallPlatform = 'android' | 'ios';

export type InstallPromptView = 'strip' | 'card';

/** How long a dismissed strip stays away; meanwhile the home page shows the card. */
export const DISMISS_FOR_MS = 30 * 24 * 60 * 60 * 1000;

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
}): InstallPlatform | null {
  if (canPrompt) return 'android';
  // iPadOS reports itself as a Mac, but a Mac has no touch screen
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) {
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
}): InstallPromptView | null {
  if (!platform || installed) return null;
  return dismissedAt !== null && now - dismissedAt < DISMISS_FOR_MS ? 'card' : 'strip';
}
