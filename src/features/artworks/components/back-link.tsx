import { Link, useCanGoBack, useRouter } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

export interface ExhibitionItemLink {
  exhibitionId: string;
  item: string;
}

/** Back to the exhibition item the reader came from, else to the previous page, else to the list. */
export function BackLink({ exhibitionItem }: { exhibitionItem?: ExhibitionItemLink }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();

  const className =
    'inline-flex h-11 items-center gap-1.5 rounded-full pr-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

  if (exhibitionItem) {
    return (
      <div className="page-width">
        <Link
          to="/expositions/$exhibitionId"
          params={{ exhibitionId: exhibitionItem.exhibitionId }}
          hash={exhibitionItem.item}
          className={className}
        >
          <ArrowLeft className="size-4" />
          Retour à l’exposition
        </Link>
      </div>
    );
  }

  return (
    <div className="page-width">
      {canGoBack ? (
        <button type="button" onClick={() => router.history.back()} className={className}>
          <ArrowLeft className="size-4" />
          Retour
        </button>
      ) : (
        <Link to="/artworks" className={className}>
          <ArrowLeft className="size-4" />
          Toutes les notices
        </Link>
      )}
    </div>
  );
}
