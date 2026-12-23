import { useEffect, useRef, useState } from 'react';

import { TITLE_SIGN } from '@/features/exhibitions/lib/promenade/room-size';
import { titleOnScreen } from '@/features/exhibitions/lib/promenade/title-sign';
import { planWalk } from '@/features/exhibitions/lib/promenade/walk';
import { cn } from '@/lib/utils';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

import { loadPanelFonts, paintPanel, setTitle } from './panel-canvas';

declare module 'react' {
  interface CSSProperties {
    '--sign-width'?: string;
    '--sign-bottom'?: string;
  }
}

interface Sign {
  title: HTMLCanvasElement;
  width: number;
  bottom: number;
}

function paintSign(exhibition: Exhibition, { clientWidth, clientHeight }: HTMLElement) {
  const title = paintPanel(setTitle(exhibition.title), TITLE_SIGN.width);

  title.className = 'w-full';

  return {
    title,
    ...titleOnScreen(planWalk(exhibition), { width: clientWidth, height: clientHeight }),
  } satisfies Sign;
}

/**
 * The bare wall of the entrance, in front of the room until it can be seen. It bears the title where
 * the room does, so the wall seems to come up around it.
 */
export function RoomLoader({ exhibition, shown }: { exhibition: Exhibition; shown: boolean }) {
  const wall = useRef<HTMLOutputElement>(null);
  const [sign, setSign] = useState<Sign>();

  useEffect(() => {
    if (!shown) {
      return;
    }

    const leaving = new AbortController();
    const { signal } = leaving;

    const paint = () => {
      if (wall.current && !signal.aborted) {
        setSign(paintSign(exhibition, wall.current));
      }
    };

    const start = async () => {
      await loadPanelFonts();

      paint();
    };

    void start();

    globalThis.addEventListener('resize', paint, { signal });

    return () => leaving.abort();
  }, [exhibition, shown]);

  return (
    <output
      ref={wall}
      className={cn(
        'fixed inset-x-0 top-0 z-30 h-svh bg-room transition-all duration-900',
        !shown && 'pointer-events-none invisible opacity-0',
      )}
    >
      <span className="sr-only">Ouverture de la promenade…</span>
      {sign && (
        <span
          aria-hidden="true"
          className="absolute top-(--sign-bottom) left-1/2 w-(--sign-width) -translate-x-1/2"
          style={{ '--sign-width': `${sign.width}px`, '--sign-bottom': `${sign.bottom}px` }}
        >
          <span
            ref={node => node?.replaceChildren(sign.title)}
            className="absolute inset-x-0 bottom-0 animate-in duration-500 fade-in-0"
          />
          <span
            className={cn(
              'absolute inset-x-1/5 top-6 h-0.5 origin-left bg-room-foreground transition-opacity duration-300 motion-safe:animate-draw',
              !shown && 'opacity-0',
            )}
          />
        </span>
      )}
    </output>
  );
}
