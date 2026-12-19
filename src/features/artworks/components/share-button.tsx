import { Share2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

/**
 * Share this page: the phone's share sheet where there is one, else the link is copied.
 */
export function ShareButton({ title, text }: { title: string; text: string }) {
  const share = async () => {
    const url = globalThis.location.origin + globalThis.location.pathname;

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }

        console.error('Sharing failed:', error);
      }

      return;
    }

    try {
      await navigator.clipboard.writeText(url);

      toast.success('Lien copié');
    } catch (error) {
      console.error('Copying the link failed:', error);

      toast.error('Le lien n’a pas pu être copié');
    }
  };

  return (
    <Button
      variant="outline"
      shape="pill"
      onClick={() => {
        void share();
      }}
    >
      <Share2 />
      Partager
    </Button>
  );
}
