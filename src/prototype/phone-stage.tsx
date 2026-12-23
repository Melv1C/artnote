/**
 * PROTOTYPE, throwaway: on a computer, every variant side by side in phone frames, each one live.
 * A phone, or a window under 48rem, gets the page itself with the switcher.
 */
import { useRouterState } from '@tanstack/react-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { VARIANTS } from './variants';

const EXPO = '/expositions/prototype-exhibition';

interface Phone {
  id: string;
  name: string;
  idea: string;
  path: string;
}

const PHONES: Phone[] = [
  { id: 'k', name: 'Exposition, la promenade', idea: 'Une grande salle, tableaux et textes au mur. « Lecture » ouvre la page actuelle.', path: `${EXPO}?variant=k` },
  { id: 'album', name: 'Notices, l’album', idea: 'La galerie, aux couleurs d’ArtNote', path: '/artworks?variant=k' },
  { id: 'now', name: 'Exposition, aujourd’hui', idea: 'Pour comparer', path: EXPO },
];

/** An earlier idea asked for by its letter, `?variant=h`, joins the others. */
const earlier = (): Phone[] => {
  const id = new URLSearchParams(globalThis.location.search).get('variant');
  if (!id || id === 'k' || !(id in VARIANTS)) return [];
  const { name, idea } = VARIANTS[id as keyof typeof VARIANTS];

  return [{ id, name: `${id.toUpperCase()}. ${name}`, idea, path: `/?variant=${id}` }];
};

const WIDE = '(width >= 48rem)';

const isStage = () =>
  import.meta.env.DEV &&
  globalThis.self === globalThis.top &&
  globalThis.matchMedia(WIDE).matches &&
  !globalThis.location.pathname.startsWith('/dashboard');

export function useOnStage() {
  // Read again on each navigation: the dashboard is not on the stage.
  useRouterState({ select: ({ location }) => location.pathname });

  return useSyncExternalStore(
    onChange => {
      const query = globalThis.matchMedia(WIDE);
      query.addEventListener('change', onChange);

      return () => query.removeEventListener('change', onChange);
    },
    isStage,
    () => false,
  );
}

const PHONE = { width: 390, height: 800 };

export function PhoneStage() {
  const [scale, setScale] = useState(1);
  const strip = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const fit = () => setScale(Math.min(1, (globalThis.innerHeight - 130) / (PHONE.height + 20)));
    fit();
    globalThis.addEventListener('resize', fit);

    // `?variant=h` opens the stage on that phone
    const wanted = new URLSearchParams(globalThis.location.search).get('variant');
    const phone = strip.current?.querySelector(`[data-phone="${wanted}"]`);
    phone?.scrollIntoView({ inline: 'center', block: 'nearest' });

    return () => globalThis.removeEventListener('resize', fit);
  }, []);

  return (
    <div
      className="flex h-dvh flex-col bg-[#dfe1e6] text-[#1d1f26]"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      <ul
        ref={strip}
        className="flex min-h-0 flex-1 items-start gap-12 overflow-x-auto px-12 pt-6"
      >
        {[...PHONES, ...earlier()].map(({ id, name, idea, path }) => {
          return (
            <li key={id} data-phone={id} className="shrink-0">
              <div style={{ width: (PHONE.width + 20) * scale, height: (PHONE.height + 20) * scale }}>
                <div
                  className="origin-top-left rounded-[3.25rem] bg-[#1d1f26] p-2.5 shadow-2xl"
                  style={{ width: PHONE.width + 20, scale: String(scale) }}
                >
                  <iframe
                    title={name}
                    src={path}
                    {...PHONE}
                    allow="geolocation; autoplay"
                    className="block rounded-[2.6rem] bg-white"
                  />
                </div>
              </div>
              <p className="mt-3 text-base font-semibold">
                {name}
              </p>
              <p className="max-w-90 text-sm text-[#50535e]">{idea}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
