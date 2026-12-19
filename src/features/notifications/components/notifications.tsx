import { Bell, BellOff, BellRing, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { InstallSheet } from '@/features/install/components/install-prompt';
import { useInstallPrompt } from '@/features/install/hooks/use-install-prompt';
import { usePushSubscription } from '@/features/notifications/hooks/use-push-subscription';
import { readStorage, writeStorage } from '@/lib/browser-storage';

const PRIVACY =
  'ArtNote garde seulement l’adresse d’envoi de cet appareil, sans lien avec un compte.';

const DISMISSED_KEY = 'artnote:notifications-invitation-dismissed';

const readDismissed = () => readStorage(DISMISSED_KEY) !== null;

function InstallFirstButton({ children, className }: { children: string; className?: string }) {
  const { opened } = useInstallPrompt();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        shape="pill"
        className={className}
        onClick={() => {
          setOpen(true);

          opened();
        }}
      >
        {children}
      </Button>
      <InstallSheet open={open} onOpenChange={setOpen} />
    </>
  );
}

/**
 * Above the notices list: invites a reader who can subscribe and has not. Gone once the device
 * is subscribed or the reader hides it; the header's bell stays.
 */
export function NotificationsInvitation() {
  const { availability, subscribed, pending, toggle } = usePushSubscription();
  const [dismissed, setDismissed] = useState(readDismissed);

  const invite =
    availability === 'install-first' || (availability === 'available' && subscribed === false);

  if (!invite || dismissed) {
    return null;
  }

  function dismiss() {
    setDismissed(true);

    writeStorage(DISMISSED_KEY, '1');
  }

  return (
    <aside className="relative mb-8 flex flex-col gap-4 rounded-2xl bg-accent p-5 pr-12 sm:flex-row sm:items-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-background">
        <BellRing className="size-5" />
      </span>
      <div className="flex-1 space-y-1">
        <p className="font-serif text-lg font-medium">Ne manquez aucune notice</p>
        <p className="text-sm text-muted-foreground">
          {availability === 'install-first'
            ? 'Ajoutez ArtNote à l’écran d’accueil de votre iPhone, puis recevez une notification à chaque nouvelle notice ou exposition.'
            : 'Recevez une notification sur cet appareil dès qu’une notice ou une exposition est publiée.'}
        </p>
        <p className="text-xs text-muted-foreground">{PRIVACY}</p>
      </div>
      {availability === 'install-first' ? (
        <InstallFirstButton>Comment faire ?</InstallFirstButton>
      ) : (
        <Button
          shape="pill"
          disabled={pending}
          onClick={() => {
            void toggle();
          }}
        >
          <Bell /> Me prévenir
        </Button>
      )}
      <button
        type="button"
        aria-label="Masquer"
        className="absolute top-3 right-3 rounded-full p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={dismiss}
      >
        <X className="size-4" />
      </button>
    </aside>
  );
}

/** In the site header: subscribe this device, stop, or learn why it cannot. Hidden where push cannot work. */
export function NotificationsBell() {
  const { availability, subscribed, pending, toggle } = usePushSubscription();

  if (availability === null || availability === 'unsupported') {
    return null;
  }

  const idleIcon = availability === 'blocked' ? BellOff : Bell;
  const Icon = subscribed === true ? BellRing : idleIcon;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={subscribed === true ? 'ghost-primary' : 'ghost'}
          size="icon"
          shape="pill"
          aria-label="Notifications"
        >
          <Icon />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3">
        <p className="font-serif text-lg font-medium">Nouvelles notices</p>
        {availability === 'install-first' && (
          <>
            <p className="text-sm text-muted-foreground">
              Sur iPhone, les notifications arrivent seulement quand ArtNote est sur l’écran
              d’accueil.
            </p>
            <InstallFirstButton className="w-full">Ajouter à l’écran d’accueil</InstallFirstButton>
          </>
        )}
        {availability === 'blocked' && (
          <p className="text-sm text-muted-foreground">
            Vous avez bloqué les notifications d’ArtNote. Autorisez-les dans les réglages du
            navigateur pour être prévenu.
          </p>
        )}
        {availability === 'available' && subscribed !== null && (
          <>
            <p className="text-sm text-muted-foreground">
              {subscribed
                ? 'Cet appareil reçoit une notification dès qu’une notice ou une exposition est publiée.'
                : 'Recevez une notification sur cet appareil dès qu’une notice ou une exposition est publiée.'}
            </p>
            <Button
              variant={subscribed ? 'outline' : 'default'}
              shape="pill"
              className="w-full"
              disabled={pending}
              onClick={() => {
                void toggle();
              }}
            >
              {subscribed ? 'Ne plus me prévenir' : 'Me prévenir'}
            </Button>
            <p className="text-xs text-muted-foreground">{PRIVACY}</p>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
