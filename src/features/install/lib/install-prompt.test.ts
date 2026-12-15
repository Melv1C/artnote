import { describe, expect, it } from 'vite-plus/test';
import { installPlatform, installPromptView } from './install-prompt';

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

const FIREFOX_ANDROID = 'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0';

describe('installPlatform', () => {
  it('offers the browser’s dialog wherever it fired beforeinstallprompt', () => {
    expect(
      installPlatform({ userAgent: FIREFOX_ANDROID, maxTouchPoints: 5, canPrompt: true }),
    ).toBe('android');
  });

  it('explains the share sheet on an iPhone, and on an iPad that reports itself as a Mac', () => {
    expect(installPlatform({ userAgent: IPHONE, maxTouchPoints: 5, canPrompt: false })).toBe('ios');
    expect(installPlatform({ userAgent: MAC, maxTouchPoints: 5, canPrompt: false })).toBe('ios');
  });

  it('offers nothing where the browser has no install flow ArtNote can explain', () => {
    expect(installPlatform({ userAgent: MAC, maxTouchPoints: 0, canPrompt: false })).toBeNull();

    expect(
      installPlatform({ userAgent: FIREFOX_ANDROID, maxTouchPoints: 5, canPrompt: false }),
    ).toBeNull();
  });
});

describe('installPromptView', () => {
  const now = Date.UTC(2026, 11, 7);

  const view = (dismissedAt: number | null, installed = false) =>
    installPromptView({ platform: 'ios', installed, dismissedAt, now });

  it('shows the strip until it is dismissed', () => {
    expect(view(null)).toBe('strip');
  });

  it('shows the card for 30 days after a dismissal, then the strip again', () => {
    expect(view(now - 1)).toBe('card');
    expect(view(now - THIRTY_DAYS + 1)).toBe('card');
    expect(view(now - THIRTY_DAYS)).toBe('strip');
  });

  it('shows nothing once installed, or where the browser cannot install', () => {
    expect(view(null, true)).toBeNull();

    expect(
      installPromptView({ platform: null, installed: false, dismissedAt: null, now }),
    ).toBeNull();
  });
});
