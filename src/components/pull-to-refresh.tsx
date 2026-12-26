import { RefreshCw } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { isStandalone } from '@/lib/standalone';

const THRESHOLD = 70;
const MAX_PULL = 110;
const RESISTANCE = 0.5;

const IGNORE_SELECTOR = '.maplibregl-map, .touch-none, [role="dialog"], [contenteditable="true"]';

function isAtTop(target: Element | null) {
  if (globalThis.scrollY > 0) {
    return false;
  }

  for (let el = target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop > 0) {
      return false;
    }
  }

  return true;
}

/** Pull the page down from its top to reload it, in the installed app only: it has no browser gesture for it. */
export function PullToRefresh() {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const indicator = indicatorRef.current;
    const icon = iconRef.current;

    if (!isStandalone() || !indicator || !icon) {
      return;
    }

    let startX = 0;
    let startY = 0;
    let pull = 0;
    let tracking = false;
    let refreshing = false;

    const render = (animate: boolean) => {
      indicator.style.transition = animate ? 'transform 200ms ease, opacity 200ms ease' : 'none';
      indicator.style.transform = `translate(-50%, ${pull - 48}px)`;
      indicator.style.opacity = String(Math.min(pull / THRESHOLD, 1));

      icon.style.transform = `rotate(${pull * 3}deg)`;
    };

    const onStart = (e: TouchEvent) => {
      const target = e.target instanceof Element ? e.target : null;

      tracking =
        !refreshing &&
        e.touches.length === 1 &&
        !target?.closest(IGNORE_SELECTOR) &&
        isAtTop(target);

      if (!tracking) {
        return;
      }

      startX = e.touches[0].clientX;

      startY = e.touches[0].clientY;

      pull = 0;
    };

    const onMove = (e: TouchEvent) => {
      if (!tracking) {
        return;
      }

      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (pull === 0 && (dy <= 0 || Math.abs(dx) > dy)) {
        tracking = false;

        return;
      }

      pull = Math.min(Math.max(dy * RESISTANCE, 0), MAX_PULL);

      render(false);
    };

    const onEnd = () => {
      if (!tracking) {
        return;
      }

      tracking = false;

      if (pull >= THRESHOLD && navigator.onLine) {
        refreshing = true;

        pull = THRESHOLD;

        render(true);

        // WARNING: an inline rotation would override the spin animation transform
        icon.style.transform = '';

        icon.classList.add('animate-spin');

        globalThis.location.reload();

        return;
      }

      pull = 0;

      render(true);
    };

    globalThis.addEventListener('touchstart', onStart, { passive: true });

    globalThis.addEventListener('touchmove', onMove, { passive: true });

    globalThis.addEventListener('touchend', onEnd);

    globalThis.addEventListener('touchcancel', onEnd);

    return () => {
      globalThis.removeEventListener('touchstart', onStart);

      globalThis.removeEventListener('touchmove', onMove);

      globalThis.removeEventListener('touchend', onEnd);

      globalThis.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  return (
    <div
      ref={indicatorRef}
      aria-hidden
      className="pointer-events-none fixed top-safe left-1/2 z-50 flex size-9 pull-hidden items-center justify-center rounded-full border bg-background text-foreground opacity-0 shadow-md"
    >
      <RefreshCw ref={iconRef} className="size-4" />
    </div>
  );
}
