/** PROTOTYPE, throwaway: the `?variant=` bar of a UI prototype. Hidden in production builds. */
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect } from 'react';

export function usePrototypeVariant<K extends string>(variants: Record<K, string>): K {
  const { variant } = useSearch({ strict: false }) as { variant?: string };
  const keys = Object.keys(variants) as K[];
  return keys.find(key => key === variant) ?? keys[0];
}

export function PrototypeSwitcher<K extends string>({
  variants,
  current,
}: {
  variants: Record<K, string>;
  current: K;
}) {
  const navigate = useNavigate();
  const keys = Object.keys(variants) as K[];
  const go = (step: number) => {
    const next = keys[(keys.indexOf(current) + step + keys.length) % keys.length];
    void navigate({
      to: '.',
      search: ((previous: Record<string, unknown>) => ({ ...previous, variant: next })) as never,
      replace: true,
      ignoreBlocker: true,
    });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, [contenteditable="true"]')) return;
      if (event.key === 'ArrowLeft') go(-1);
      if (event.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (import.meta.env.PROD) return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-black px-2 py-1 font-mono text-sm text-white shadow-xl ring-2 ring-fuchsia-500">
      <button type="button" aria-label="Variante précédente" onClick={() => go(-1)} className="p-1">
        <ChevronLeft className="size-4" />
      </button>
      <span>
        {current} ({variants[current]})
      </span>
      <button type="button" aria-label="Variante suivante" onClick={() => go(1)} className="p-1">
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
