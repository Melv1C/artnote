import { Button } from '@/components/ui/button';
import { InstallSheet } from '@/features/install/components/install-prompt';
import { useInstallPrompt } from '@/features/install/hooks/use-install-prompt';
import { Bell, BellOff } from 'lucide-react';
import { useState } from 'react';
import { usePushSubscription } from '../hooks/use-push-subscription';

/** On an iPhone in the browser: notifications need ArtNote on the home screen first. */
function InstallFirstButton() {
  const { opened } = useInstallPrompt();
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="mt-4">
      <Button
        variant="outline"
        className="h-auto rounded-full whitespace-normal"
        onClick={() => {
          setSheetOpen(true);
          opened();
        }}
      >
        <Bell /> Ajoutez ArtNote à l’écran d’accueil pour recevoir les notifications
      </Button>
      <InstallSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}

/**
 * On the notices list: subscribe this device to notifications, or stop. On an iPhone in the
 * browser, leads to the install steps; says when the reader blocked notifications; hidden where
 * push cannot work.
 */
export function NotificationsButton() {
  const { availability, subscribed, pending, toggle } = usePushSubscription();
  if (availability === 'install-first') return <InstallFirstButton />;
  if (availability === 'blocked') {
    return (
      <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff className="size-4" /> Notifications bloquées dans les réglages du navigateur
      </p>
    );
  }
  if (subscribed === null) return null;
  return (
    <div className="mt-4 space-y-2">
      <Button
        variant="outline"
        className="rounded-full"
        disabled={pending}
        onClick={() => void toggle()}
      >
        {subscribed ? (
          <>
            <BellOff /> Ne plus recevoir les nouvelles notices
          </>
        ) : (
          <>
            <Bell /> Recevoir les nouvelles notices
          </>
        )}
      </Button>
      <p className="text-sm text-muted-foreground">
        ArtNote conserve seulement l’adresse d’envoi de cet appareil, sans lien avec un compte, et
        la supprime quand vous arrêtez avec ce même bouton.
      </p>
    </div>
  );
}
