import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';

import { useMap } from './use-map';

/** Zoom in and out buttons, at the map's top right. */
export function MapControls() {
  const { map } = useMap();

  const zoomBy = (levels: number) => {
    map?.zoomTo(map.getZoom() + levels, { duration: 300 });
  };

  return (
    <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
      <div className="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm [&>button:not(:last-child)]:border-b [&>button:not(:last-child)]:border-border">
        <ControlButton onClick={() => zoomBy(1)} label="Zoomer">
          <Plus className="size-4" />
        </ControlButton>
        <ControlButton onClick={() => zoomBy(-1)} label="Dézoomer">
          <Minus className="size-4" />
        </ControlButton>
      </div>
    </div>
  );
}

function ControlButton({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      type="button"
      className="flex size-8 items-center justify-center transition-colors first:rounded-t-md last:rounded-b-md hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset dark:hover:bg-accent/40"
    >
      {children}
    </button>
  );
}
