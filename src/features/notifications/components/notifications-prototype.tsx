// PROTOTYPE, throwaway (branch prototype/notifications-button): where and how to offer
// notifications. Four variants and the current button on /artworks, switched with ?variant=
// and the simulated device state with ?state=. No real subscription: the toggle is a stub.
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { InstallSheet } from '@/features/install/components/install-prompt';
import { cn } from '@/lib/utils';
import { Bell, BellOff, BellRing, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';

const VARIANTS = [
  { key: '0', name: 'Actuel : bouton sous le titre' },
  { key: 'A', name: 'Cloche à côté du titre' },
  { key: 'B', name: 'Encart dans la liste' },
  { key: 'C', name: 'Cloche dans l’en-tête du site' },
  { key: 'D', name: 'Puce dans la barre de recherche' },
] as const;
const STATES = [
  { key: 'off', name: 'pas abonné' },
  { key: 'on', name: 'abonné' },
  { key: 'ios', name: 'iPhone, pas installé' },
  { key: 'blocked', name: 'bloqué' },
] as const;
type Variant = (typeof VARIANTS)[number]['key'];
type DeviceState = (typeof STATES)[number]['key'];

// --- state shared by the slots, kept in memory and mirrored in the URL ---

let current: { variant: Variant; state: DeviceState } | null = null;
const listeners = new Set<() => void>();

function readUrl() {
  const params = new URLSearchParams(window.location.search);
  const variant = VARIANTS.find(v => v.key === params.get('variant'))?.key ?? 'A';
  const state = STATES.find(s => s.key === params.get('state'))?.key ?? 'off';
  return { variant, state };
}

function set(next: Partial<{ variant: Variant; state: DeviceState }>) {
  current = { ...(current ?? readUrl()), ...next };
  const url = new URL(window.location.href);
  url.searchParams.set('variant', current.variant);
  url.searchParams.set('state', current.state);
  window.history.replaceState(window.history.state, '', url);
  listeners.forEach(l => l());
}

function usePrototype() {
  const snapshot = useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (current ??= readUrl()),
    () => null,
  );
  return snapshot;
}

/** Renders its child only for one variant. */
function useActive(variant: Variant) {
  const p = usePrototype();
  return p?.variant === variant ? p.state : null;
}

const PRIVACY =
  'ArtNote garde seulement l’adresse d’envoi de cet appareil, sans lien avec un compte.';

// --- the current button, for comparison ---

export function SlotUnderTitle() {
  const state = useActive('0');
  if (!state) return null;
  if (state === 'ios') {
    return (
      <Button variant="outline" className="mt-4 h-auto rounded-full whitespace-normal">
        <Bell /> Ajoutez ArtNote à l’écran d’accueil pour recevoir les notifications
      </Button>
    );
  }
  if (state === 'blocked') {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff className="size-4" /> Notifications bloquées dans les réglages du navigateur
      </p>
    );
  }
  return (
    <div className="mt-4 space-y-2">
      <Button
        variant="outline"
        className="rounded-full"
        onClick={() => set({ state: state === 'on' ? 'off' : 'on' })}
      >
        {state === 'on' ? <BellOff /> : <Bell />}
        {state === 'on'
          ? 'Ne plus recevoir les nouvelles notices'
          : 'Recevoir les nouvelles notices'}
      </Button>
      <p className="text-sm text-muted-foreground">{PRIVACY}</p>
    </div>
  );
}

// --- the panel A and C open from a bell ---

function BellPanel({ state }: { state: DeviceState }) {
  const [installOpen, setInstallOpen] = useState(false);
  return (
    <div className="space-y-3">
      <p className="font-serif text-lg font-medium">Nouvelles notices</p>
      {state === 'ios' && (
        <>
          <p className="text-sm text-muted-foreground">
            Sur iPhone, les notifications arrivent seulement quand ArtNote est sur l’écran
            d’accueil.
          </p>
          <Button className="w-full rounded-full" onClick={() => setInstallOpen(true)}>
            Ajouter à l’écran d’accueil
          </Button>
          <InstallSheet open={installOpen} onOpenChange={setInstallOpen} />
        </>
      )}
      {state === 'blocked' && (
        <p className="text-sm text-muted-foreground">
          Vous avez bloqué les notifications d’ArtNote. Autorisez-les dans les réglages du
          navigateur pour être prévenu.
        </p>
      )}
      {(state === 'off' || state === 'on') && (
        <>
          <p className="text-sm text-muted-foreground">
            Une notification sur cet appareil dès qu’une notice est publiée.
          </p>
          <Button
            variant={state === 'on' ? 'outline' : 'default'}
            className="w-full rounded-full"
            onClick={() => set({ state: state === 'on' ? 'off' : 'on' })}
          >
            {state === 'on' ? 'Ne plus me prévenir' : 'Me prévenir'}
          </Button>
          <p className="text-xs text-muted-foreground">{PRIVACY}</p>
        </>
      )}
    </div>
  );
}

function BellButton({ state, className }: { state: DeviceState; className?: string }) {
  const Icon = state === 'on' ? BellRing : state === 'blocked' ? BellOff : Bell;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn('relative rounded-full', state === 'on' && 'text-primary', className)}
          aria-label={
            state === 'on' ? 'Notifications activées' : 'Être prévenu des nouvelles notices'
          }
        >
          <Icon />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <BellPanel state={state} />
      </PopoverContent>
    </Popover>
  );
}

// --- A: a bell beside the page title ---

export function SlotBesideTitle() {
  const state = useActive('A');
  if (!state) return null;
  return <BellButton state={state} className="size-11 border [&_svg]:size-5" />;
}

// --- B: a card between the search bar and the notices ---

export function SlotAboveList() {
  const state = useActive('B');
  const [installOpen, setInstallOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => setHidden(false), [state]);
  if (!state || hidden) return null;

  if (state === 'on') {
    return (
      <p className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Check className="size-4 text-primary" /> Vous serez prévenu à chaque nouvelle notice.
        <button className="underline underline-offset-4" onClick={() => set({ state: 'off' })}>
          Arrêter
        </button>
      </p>
    );
  }
  return (
    <aside className="relative mb-8 flex flex-col gap-4 rounded-2xl bg-accent p-5 sm:flex-row sm:items-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-background">
        {state === 'blocked' ? <BellOff className="size-5" /> : <BellRing className="size-5" />}
      </span>
      <div className="flex-1">
        <p className="font-serif text-lg font-medium">Ne manquez aucune notice</p>
        <p className="text-sm text-muted-foreground">
          {state === 'ios'
            ? 'Ajoutez ArtNote à l’écran d’accueil de votre iPhone, puis recevez une notification à chaque nouvelle notice.'
            : state === 'blocked'
              ? 'Les notifications d’ArtNote sont bloquées : autorisez-les dans les réglages du navigateur.'
              : 'Recevez une notification sur cet appareil dès qu’une notice est publiée.'}
        </p>
      </div>
      {state === 'off' && (
        <Button className="rounded-full" onClick={() => set({ state: 'on' })}>
          <Bell /> Me prévenir
        </Button>
      )}
      {state === 'ios' && (
        <>
          <Button className="rounded-full" onClick={() => setInstallOpen(true)}>
            Comment faire ?
          </Button>
          <InstallSheet open={installOpen} onOpenChange={setInstallOpen} />
        </>
      )}
      <button
        aria-label="Masquer"
        className="absolute top-3 right-3 text-muted-foreground"
        onClick={() => setHidden(true)}
      >
        <X className="size-4" />
      </button>
    </aside>
  );
}

// --- C: a bell in the site header, on every page ---

export function SlotHeader() {
  const state = useActive('C');
  if (!state) return null;
  return <BellButton state={state} />;
}

// --- D: a toggle chip beside search and sort ---

export function SlotFilterBar() {
  const state = useActive('D');
  const [installOpen, setInstallOpen] = useState(false);
  if (!state) return null;
  const on = state === 'on';
  const chip = (
    <Button
      variant={on ? 'default' : 'outline'}
      className="h-10 shrink-0 rounded-full"
      aria-pressed={on}
      onClick={() => {
        if (state === 'off' || state === 'on') set({ state: on ? 'off' : 'on' });
        if (state === 'ios') setInstallOpen(true);
      }}
    >
      {on ? <BellRing /> : state === 'blocked' ? <BellOff /> : <Bell />}
      <span className="hidden sm:inline">{on ? 'Prévenu' : 'Me prévenir'}</span>
    </Button>
  );
  if (state === 'blocked') {
    return (
      <Popover>
        <PopoverTrigger asChild>{chip}</PopoverTrigger>
        <PopoverContent className="w-64 text-sm">
          Notifications bloquées : autorisez-les dans les réglages du navigateur.
        </PopoverContent>
      </Popover>
    );
  }
  return (
    <>
      {chip}
      <InstallSheet open={installOpen} onOpenChange={setInstallOpen} />
    </>
  );
}

// --- the floating switcher (dev only) ---

export function PrototypeSwitcher() {
  const p = usePrototype();
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, [contenteditable]')) return;
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!import.meta.env.DEV || !p) return null;
  const index = VARIANTS.findIndex(v => v.key === p.variant);
  return (
    <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-1.5 rounded-2xl bg-black/90 px-3 py-2 text-xs text-white shadow-xl md:bottom-6">
      <div className="flex items-center gap-2">
        <button aria-label="Variante précédente" onClick={() => step(-1)}>
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-52 text-center font-medium">
          {p.variant} · {VARIANTS[index].name}
        </span>
        <button aria-label="Variante suivante" onClick={() => step(1)}>
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="flex gap-1">
        {STATES.map(s => (
          <button
            key={s.key}
            onClick={() => set({ state: s.key })}
            className={cn(
              'rounded-full px-2 py-0.5',
              s.key === p.state ? 'bg-white text-black' : 'text-white/70',
            )}
          >
            {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function step(delta: number) {
  const p = current ?? readUrl();
  const index = VARIANTS.findIndex(v => v.key === p.variant);
  set({ variant: VARIANTS[(index + delta + VARIANTS.length) % VARIANTS.length].key });
}
