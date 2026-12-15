import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      type="button"
      onClick={event => {
        event.stopPropagation();

        onClick();
      }}
      className="size-11 rounded-full text-white hover:bg-white/20 hover:text-white md:size-11"
      aria-label={label}
    >
      {children}
    </Button>
  );
}

/** The viewer's zoom out, fit and zoom in buttons, under the image. */
export function ZoomControls({
  zoomIn,
  zoomOut,
  resetTransform,
}: {
  zoomIn: () => unknown;
  zoomOut: () => unknown;
  resetTransform: () => unknown;
}) {
  return (
    <div className="pb-safe absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/70 to-transparent pt-10">
      <div className="mb-4 flex gap-1 rounded-full bg-white/10 p-1 backdrop-blur-md">
        <ZoomButton
          label="Dézoomer"
          onClick={() => {
            void zoomOut();
          }}
        >
          <Minus className="size-5" />
        </ZoomButton>
        <ZoomButton
          label="Ajuster à l’écran"
          onClick={() => {
            void resetTransform();
          }}
        >
          <RotateCcw className="size-5" />
        </ZoomButton>
        <ZoomButton
          label="Zoomer"
          onClick={() => {
            void zoomIn();
          }}
        >
          <Plus className="size-5" />
        </ZoomButton>
      </div>
    </div>
  );
}
