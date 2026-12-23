import type { PopupOptions } from 'maplibre-gl';
import { type ReactNode, useEffect, useEffectEvent } from 'react';
import { createPortal } from 'react-dom';

import { useConstant } from '@/hooks/use-constant';
import { cn } from '@/lib/utils';

import { useMap, useMapLib } from './use-map';

type MapPopupProps = {
  longitude: number;
  latitude: number;
  /** Called when MapLibre closes the popup, not when it unmounts. */
  onClose?: () => void;
  children: ReactNode;
  className?: string;
} & Omit<PopupOptions, 'className' | 'closeButton'>;

/** A MapLibre popup at a position; its options other than the position apply once, on creation. */
export function MapPopup({
  longitude,
  latitude,
  onClose,
  children,
  className,
  ...popupOptions
}: MapPopupProps) {
  const { map } = useMap();
  const mapLib = useMapLib();
  const container = useConstant(() => document.createElement('div'));

  const popup = useConstant(() =>
    new mapLib.Popup({ offset: 16, ...popupOptions, closeButton: false })
      .setMaxWidth('none')
      .setLngLat([longitude, latitude]),
  );

  const handleClose = useEffectEvent(() => onClose?.());

  useEffect(() => {
    if (!map) {
      return;
    }

    const onPopupClose = () => handleClose();

    popup.on('close', onPopupClose);

    popup.setDOMContent(container);

    popup.addTo(map);

    return () => {
      // WARNING: removing the popup fires 'close' too: stop listening first
      popup.off('close', onPopupClose);

      popup.remove();
    };
  }, [map, popup, container]);

  useEffect(() => {
    const current = popup.getLngLat();

    if (current.lng !== longitude || current.lat !== latitude) {
      popup.setLngLat([longitude, latitude]);
    }
  }, [popup, longitude, latitude]);

  return createPortal(
    <div
      className={cn(
        'relative max-w-62 animate-in rounded-md border bg-popover p-3 text-popover-foreground shadow-md duration-200 ease-out fade-in-0 zoom-in-95',
        className,
      )}
    >
      {children}
    </div>,
    container,
  );
}
