import { Button } from '@/components/ui/button';
import { Bell, BellOff } from 'lucide-react';
import { usePushSubscription } from '../hooks/use-push-subscription';

/** On the notices list: subscribe this device to notifications, or stop. Hidden where push cannot work. */
export function NotificationsButton() {
  const { subscribed, pending, toggle } = usePushSubscription();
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
