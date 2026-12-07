/**
 * PROTOTYPE, throw away. Three variants of a prompt that asks a phone reader to install ArtNote,
 * on every public page (MainLayout), switchable with `?variant=A|B|C` and `?platform=android|ios`.
 * Question: what should the install prompt look like? Nothing here is wired: "Installer" stubs
 * the browser's dialog, and closing a prompt lasts until the switcher's "Réafficher".
 */
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  MapPin,
  RotateCcw,
  Share,
  SquarePlus,
  Maximize,
  X,
} from 'lucide-react';
import { useLocation } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

type Platform = 'android' | 'ios';
const VARIANTS = ['A', 'B', 'C', 'D'] as const;
type Variant = (typeof VARIANTS)[number];
const NAMES: Record<Variant, string> = {
  A: 'Bandeau fixe',
  B: 'Feuille du bas',
  C: 'Carte en fin de page',
  D: 'Bandeau haut → feuille, carte accueil',
};

interface PromptProps {
  platform: Platform;
  onClose?: () => void;
}

function install() {
  toast('(prototype) Le navigateur ouvrirait ici sa fenêtre d’installation.');
}

function AppIcon({ className }: { className?: string }) {
  return (
    <img
      src="/icon-192.png"
      alt=""
      className={cn('shrink-0 rounded-[22%] shadow-sm ring-1 ring-border/60', className)}
    />
  );
}

/** The two iOS steps, with the icons Safari shows. */
function IosSteps({ compact }: { compact?: boolean }) {
  return (
    <ol className={cn('space-y-2', compact ? 'text-sm' : 'text-[0.9375rem]')}>
      <li className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
          <Share className="size-4 text-[#007aff]" />
        </span>
        <span>
          Touchez <strong>Partager</strong> dans la barre de Safari.
        </span>
      </li>
      <li className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
          <SquarePlus className="size-4" />
        </span>
        <span>
          Choisissez <strong>Sur l’écran d’accueil</strong>.
        </span>
      </li>
    </ol>
  );
}

/** A: a slim strip above the tab bar, always there until closed; iOS unfolds the steps. */
function VariantA({ platform, onClose }: PromptProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed inset-x-0 bottom-[calc(var(--tabbar-height)+env(safe-area-inset-bottom))] z-30 border-t border-border/60 bg-background/95 backdrop-blur md:hidden">
      {open && (
        <div className="border-b border-border/60 px-4 py-3">
          <IosSteps compact />
        </div>
      )}
      <div className="flex items-center gap-3 px-3 py-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground"
        >
          <X className="size-4" />
        </button>
        <AppIcon className="size-9" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-medium">ArtNote</p>
          <p className="truncate text-xs text-muted-foreground">Sur votre écran d’accueil</p>
        </div>
        {platform === 'android' ? (
          <Button size="sm" className="rounded-full" onClick={install}>
            Installer
          </Button>
        ) : (
          <Button
            size="sm"
            variant={open ? 'secondary' : 'default'}
            className="rounded-full"
            onClick={() => setOpen(o => !o)}
          >
            {open ? 'Compris' : 'Comment ?'}
          </Button>
        )}
      </div>
    </div>
  );
}

/** B: a bottom sheet over the page, once, that sells the app before asking. */
function VariantB({ platform, onClose }: PromptProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40 md:hidden" onClick={onClose}>
      <div
        className="pb-safe w-full rounded-t-3xl bg-background px-6 pt-3 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-muted-foreground/30" />
        <div className="flex flex-col items-center text-center">
          <AppIcon className="size-16" />
          <h2 className="mt-4 font-serif text-2xl font-medium tracking-tight">
            Emportez ArtNote au musée
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Une icône sur votre écran d’accueil, et les notices s’ouvrent en plein écran.
          </p>
        </div>
        <ul className="my-5 space-y-2 text-sm">
          <li className="flex items-center gap-3">
            <MapPin className="size-4 text-primary" /> Devant le tableau, en un geste
          </li>
          <li className="flex items-center gap-3">
            <Download className="size-4 text-primary" /> Rien à télécharger depuis un store
          </li>
          <li className="flex items-center gap-3">
            <Maximize className="size-4 text-primary" /> Plus de barre de navigateur
          </li>
        </ul>
        {platform === 'android' ? (
          <Button size="lg" className="w-full rounded-full" onClick={install}>
            Installer l’application
          </Button>
        ) : (
          <div className="rounded-2xl bg-muted/60 p-4">
            <IosSteps />
          </div>
        )}
        <Button variant="ghost" className="mt-2 mb-3 w-full" onClick={onClose}>
          Plus tard
        </Button>
      </div>
    </div>
  );
}

/** C: a card in the flow, at the end of the page, never over the content. */
function VariantC({ platform, onClose }: PromptProps) {
  return (
    <aside className="mx-4 mt-8 mb-8 rounded-2xl border border-border/70 bg-accent/40 p-5 md:hidden">
      <div className="flex items-start gap-4">
        <AppIcon className="size-12" />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl leading-tight font-medium">
            ArtNote, comme une application
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajoutez-la à votre écran d’accueil pour retrouver vos notices pendant la visite.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="-mt-1 -mr-1 flex size-8 items-center justify-center rounded-full text-muted-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="mt-4">
        {platform === 'android' ? (
          <Button className="w-full rounded-full" onClick={install}>
            <Download /> Installer
          </Button>
        ) : (
          <IosSteps compact />
        )}
      </div>
    </aside>
  );
}

/** D: a slim strip under the header; a tap opens B's sheet, the cross dismisses it for good. */
function VariantD({ platform, onClose }: PromptProps) {
  const [sheet, setSheet] = useState(false);
  return (
    <>
      <div className="sticky top-[calc(env(safe-area-inset-top)+var(--header-height))] z-30 flex items-center border-b border-border/60 bg-accent/60 backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => setSheet(true)}
          className="flex min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left"
        >
          <AppIcon className="size-7" />
          <span className="min-w-0 flex-1 truncate text-sm">
            <strong className="font-medium">Installez ArtNote</strong>{' '}
            <span className="text-muted-foreground">sur votre téléphone</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-10 shrink-0 items-center justify-center text-muted-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
      {sheet && <VariantB platform={platform} onClose={() => setSheet(false)} />}
    </>
  );
}

function readParam<T extends string>(name: string, allowed: readonly T[], fallback: T): T {
  const value = new URLSearchParams(window.location.search).get(name);
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function writeParam(name: string, value: string) {
  const url = new URL(window.location.href);
  url.searchParams.set(name, value);
  window.history.replaceState(window.history.state, '', url);
}

/** Mounts the chosen variant and the switcher; dev server only. */
export function InstallPromptPrototype({ slot }: { slot: 'top' | 'overlay' | 'end' }) {
  const isHome = useLocation({ select: location => location.pathname === '/' });
  const [variant, setVariant] = useState<Variant | null>(null);
  const [platform, setPlatform] = useState<Platform>('android');
  const [closed, setClosed] = useState(false);

  // Read the URL after hydration, and follow changes made by the other slot's switcher
  useEffect(() => {
    const sync = () => {
      setVariant(readParam('variant', VARIANTS, 'A'));
      setPlatform(readParam('platform', ['android', 'ios'] as const, 'android'));
    };
    sync();
    window.addEventListener('install-prototype', sync);
    const reopen = () => setClosed(false);
    window.addEventListener('install-prototype-reopen', reopen);
    const dismiss = () => setClosed(true);
    window.addEventListener('install-prototype-dismiss', dismiss);
    return () => {
      window.removeEventListener('install-prototype-dismiss', dismiss);
      window.removeEventListener('install-prototype', sync);
      window.removeEventListener('install-prototype-reopen', reopen);
    };
  }, []);

  useEffect(() => {
    if (slot !== 'overlay' || !variant) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!import.meta.env.DEV || !variant) return null;

  function set(name: string, value: string) {
    writeParam(name, value);
    window.dispatchEvent(new Event('install-prototype'));
  }
  function step(delta: number) {
    const i = VARIANTS.indexOf(variant!);
    set('variant', VARIANTS[(i + delta + VARIANTS.length) % VARIANTS.length]);
  }

  const props = { platform, onClose: () => setClosed(true) };

  if (slot === 'top') {
    const dismiss = () => window.dispatchEvent(new Event('install-prototype-dismiss'));
    return !closed && variant === 'D' ? <VariantD platform={platform} onClose={dismiss} /> : null;
  }
  if (slot === 'end') {
    // D: once the strip is dismissed, the home page keeps the card, which can't be closed
    if (variant === 'D') return closed && isHome ? <VariantC platform={platform} /> : null;
    return !closed && variant === 'C' ? <VariantC {...props} /> : null;
  }

  return (
    <>
      {!closed && variant === 'A' && <VariantA {...props} />}
      {!closed && variant === 'B' && <VariantB {...props} />}
      {/* At the top on a phone, where the variants never are */}
      <div className="fixed top-[calc(env(safe-area-inset-top)+0.5rem)] left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-900 px-1.5 py-1 text-xs text-white shadow-lg ring-2 ring-fuchsia-500">
        <button type="button" className="p-1" onClick={() => step(-1)} aria-label="Précédent">
          <ChevronLeft className="size-4" />
        </button>
        <span className="font-mono whitespace-nowrap">
          {variant} ({NAMES[variant]})
        </span>
        <button type="button" className="p-1" onClick={() => step(1)} aria-label="Suivant">
          <ChevronRight className="size-4" />
        </button>
        <button
          type="button"
          className="rounded-full bg-white/15 px-2 py-0.5 font-mono"
          onClick={() => set('platform', platform === 'android' ? 'ios' : 'android')}
        >
          {platform}
        </button>
        <button
          type="button"
          className="p-1"
          aria-label="Réafficher"
          onClick={() => {
            setClosed(false);
            window.dispatchEvent(new Event('install-prototype-reopen'));
          }}
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>
    </>
  );
}
