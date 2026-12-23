/** PROTOTYPE, throwaway: the bar that flips between the variants. Never in a production build. */
import { useNavigate } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import { ORDER, useVariant, VARIANTS, type Variant } from './variants';

export function PrototypeSwitcher() {
  const variant = useVariant();
  const navigate = useNavigate();

  const go = (next: Variant | undefined) => {
    void navigate({
      to: '.',
      replace: true,
      resetScroll: true,
      search: prev => ({ ...prev, variant: next }),
    });
  };

  const step = (by: number) =>
    go(ORDER[((ORDER as readonly (Variant | undefined)[]).indexOf(variant) + by + ORDER.length) % ORDER.length]);

  const [framed, setFramed] = useState(false);

  useEffect(() => setFramed(globalThis.self !== globalThis.top), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable=true], [role=dialog]');

      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    };

    globalThis.addEventListener('keydown', onKey);

    return () => globalThis.removeEventListener('keydown', onKey);
  });

  // In a phone frame, the stage around it names the variant.
  if (import.meta.env.PROD || framed) return null;

  const button =
    'grid size-9 place-items-center rounded-full hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white';

  return (
    <aside
      aria-label="Prototype"
      className="proto-switcher fixed left-1/2 z-[100] flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#ff2e88] p-1 text-white shadow-xl"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      <button type="button" aria-label="Variante précédente" className={button} onClick={() => step(-1)}>
        <ChevronLeft className="size-5" />
      </button>
      <p
        className="min-w-32 px-1 text-center text-sm font-semibold whitespace-nowrap"
        title={variant ? VARIANTS[variant].idea : 'Le design actuel'}
      >
        {variant ? `${variant.toUpperCase()}. ${VARIANTS[variant].name}` : 'Actuel'}
      </p>
      <button type="button" aria-label="Variante suivante" className={button} onClick={() => step(1)}>
        <ChevronRight className="size-5" />
      </button>
    </aside>
  );
}
