import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { CONCLUSION, INTRODUCTION } from '@/features/exhibitions/lib/promenade/sections';
import { readStorage, writeStorage } from '@/lib/browser-storage';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

const STORAGE_KEY = 'artnote:exhibition-view';

export type ExhibitionView = 'promenade' | 'lecture';

const STILL_QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const query = globalThis.matchMedia(STILL_QUERY);

  query.addEventListener('change', onChange);

  return () => query.removeEventListener('change', onChange);
}

const sectionOf = (id: string) => document.querySelector(`#${CSS.escape(id)}`);

function firstView() {
  const chosen = readStorage(STORAGE_KEY);

  if (chosen === 'promenade' || chosen === 'lecture') {
    return chosen;
  }

  return globalThis.matchMedia(STILL_QUERY).matches ? 'lecture' : 'promenade';
}

function readStop({ items }: Exhibition) {
  if (globalThis.scrollY < 60) {
    return;
  }

  const line = globalThis.innerHeight * 0.4;

  return [INTRODUCTION, ...items.map(({ id }) => id), CONCLUSION].findLast(id => {
    const top = sectionOf(id)?.getBoundingClientRect().top;

    return top !== undefined && top < line;
  });
}

/**
 * How the reader sees an exhibition: walking through its room, or reading it as a page. Undefined
 * until the browser says what they chose last. Changing the view keeps their place: `place` is
 * the id of the stop they are at.
 */
export function useExhibitionView(exhibition: Exhibition) {
  const [picked, setPicked] = useState<ExhibitionView>();
  const [canWalk, setCanWalk] = useState(true);
  const first = useSyncExternalStore(subscribe, firstView, () => null);
  const view = picked ?? first;

  const place = useRef(
    typeof document === 'undefined' ? undefined : document.location.hash.slice(1) || undefined,
  );

  useLayoutEffect(() => {
    if (view !== 'lecture') {
      return;
    }

    const section = place.current ? sectionOf(place.current) : null;

    if (section) {
      section.scrollIntoView({ behavior: 'instant' });
    } else {
      globalThis.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [view]);

  const change = (next: ExhibitionView) => {
    if (view === 'lecture') {
      place.current = readStop(exhibition);
    }

    writeStorage(STORAGE_KEY, next);

    setPicked(next);
  };

  const readFrom = useCallback((id: string | undefined) => {
    place.current = id;

    setPicked('lecture');
  }, []);

  const stayOut = useCallback(() => {
    setCanWalk(false);

    setPicked('lecture');
  }, []);

  return { view, canWalk, place, change, readFrom, stayOut };
}
