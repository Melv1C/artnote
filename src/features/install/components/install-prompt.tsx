import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { ChevronRight, Download, MapPin, Maximize, Share, SquarePlus, X } from 'lucide-react';
import { useState } from 'react';
import { useInstallPrompt } from '../hooks/use-install-prompt';
import type { InstallPlatform } from '../lib/install-prompt';

function AppIcon({ className }: { className?: string }) {
  return (
    <img
      src="/icon-192.png"
      alt=""
      className={cn('shrink-0 rounded-[22%] shadow-sm ring-1 ring-border/60', className)}
    />
  );
}

/** How to add the site from the share sheet, the only way on iOS, in any browser. */
function IosSteps({ className }: { className?: string }) {
  return (
    <ol className={cn('space-y-2 text-sm', className)}>
      <li className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
          <Share className="size-4 text-[#007aff]" />
        </span>
        <span>
          Touchez <strong>Partager</strong> (parfois sous <strong>⋯</strong>).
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

/** The browser's install dialog where it has one, the share sheet's steps on iOS. */
function InstallAction({
  platform,
  install,
  className,
}: {
  platform: InstallPlatform;
  install: () => void;
  className?: string;
}) {
  if (platform === 'ios') return <IosSteps className={className} />;
  return (
    <Button size="lg" className={cn('w-full rounded-full', className)} onClick={install}>
      <Download /> Installer l’application
    </Button>
  );
}

const BENEFITS = [
  { icon: MapPin, text: 'Devant le tableau, en un geste' },
  { icon: Download, text: 'Rien à télécharger depuis un store' },
  { icon: Maximize, text: 'Plus de barre de navigateur' },
];

/** Why and how to install ArtNote, opened from the strip, the notifications invitation or the bell. */
export function InstallSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { platform, install } = useInstallPrompt();
  if (!platform) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="pb-safe gap-0 rounded-t-3xl px-6 pt-8">
        <div className="flex flex-col items-center text-center">
          <AppIcon className="size-16" />
          <SheetTitle className="mt-4 font-serif text-2xl font-medium tracking-tight">
            Emportez ArtNote au musée
          </SheetTitle>
          <SheetDescription className="mt-1">
            Une icône sur votre écran d’accueil, et les notices s’ouvrent en plein écran.
          </SheetDescription>
        </div>
        <ul className="my-5 space-y-2 text-sm">
          {BENEFITS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <Icon className="size-4 text-primary" /> {text}
            </li>
          ))}
        </ul>
        <InstallAction
          platform={platform}
          install={() => {
            onOpenChange(false);
            install();
          }}
          className={platform === 'ios' ? 'rounded-2xl bg-muted/60 p-4' : undefined}
        />
        <SheetClose asChild>
          <Button variant="ghost" className="mt-2 mb-3 w-full">
            Plus tard
          </Button>
        </SheetClose>
      </SheetContent>
    </Sheet>
  );
}

/**
 * A slim strip under the header on phones, until the reader installs ArtNote or dismisses it. A
 * tap opens a sheet that tells why and how.
 */
export function InstallStrip() {
  const { platform, view, opened, dismiss } = useInstallPrompt();
  const [sheetOpen, setSheetOpen] = useState(false);
  if (!platform || view !== 'strip') return null;

  return (
    <div className="flex items-center border-b border-border/60 bg-accent/80 backdrop-blur md:hidden">
      <button
        type="button"
        onClick={() => {
          setSheetOpen(true);
          opened();
        }}
        className="flex min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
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
        onClick={dismiss}
        aria-label="Ne plus afficher"
        className="flex size-11 shrink-0 items-center justify-center text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <X className="size-4" />
      </button>

      <InstallSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}

/** On the home page, on phones, while the strip is dismissed: the offer stays within reach. */
export function InstallCard({ className }: { className?: string }) {
  const { platform, view, install } = useInstallPrompt();
  if (!platform || view !== 'card') return null;

  return (
    <aside
      aria-labelledby="install-card-title"
      className={cn('rounded-2xl border border-border/70 bg-accent/40 p-5 md:hidden', className)}
    >
      <div className="flex items-start gap-4">
        <AppIcon className="size-12" />
        <div className="min-w-0">
          <h2 id="install-card-title" className="font-serif text-xl leading-tight font-medium">
            ArtNote, comme une application
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajoutez-la à votre écran d’accueil pour retrouver vos notices pendant la visite.
          </p>
        </div>
      </div>
      <InstallAction platform={platform} install={install} className="mt-4" />
    </aside>
  );
}
