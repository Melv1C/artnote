/** PROTOTYPE, throwaway: pieces the phone variants (f to j) share. No layout of their own. */
import { Link, useRouter } from '@tanstack/react-router';
import { Ellipsis, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

import type { Detail } from './details';
import type { Notice } from './notices';
import { AccountControls } from './shared';

export const FOCUS = 'outline-none focus-visible:ring-3 focus-visible:ring-ring';

/** Everything that is not the variant's own idea: the other pages, the theme and the account. */
export function MoreMenu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => router.subscribe('onResolved', () => setOpen(false)), [router]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Menu"
        className={cn('grid size-11 place-items-center rounded-full', FOCUS, className)}
      >
        <Ellipsis className="size-6" />
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-3xl p-6 pb-10 [&>button]:hidden">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Les autres pages et votre compte</SheetDescription>
        <SheetClose
          aria-label="Fermer"
          className={cn('absolute top-4 right-4 grid size-11 place-items-center', FOCUS)}
        >
          <X className="size-5" />
        </SheetClose>
        <ul className="space-y-1 text-2xl">
          {(
            [
              ['/', 'Accueil'],
              ['/artworks', 'Toutes les notices'],
              ['/expositions', 'Expositions'],
              ['/carte', 'Carte'],
              ['/about', 'À propos'],
            ] as const
          ).map(([to, label]) => (
            <li key={to}>
              <Link to={to} className={cn('block py-2', FOCUS)}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 -ml-2">
          {/* These five have a light theme only */}
          <AccountControls theme={false} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Keeps a detail's square inside the painting. */
export const clamp = (value: number, size: number) =>
  size >= 1 ? 0.5 : Math.min(1 - size / 2, Math.max(size / 2, value));

/** A detail filling a square: the parent sets its size and shape. */
export function Crop({ notice, detail }: { notice: Notice; detail: Detail }) {
  const { w } = detail;
  const h = w * notice.ratio;

  return (
    <img
      src={notice.image?.url}
      alt=""
      decoding="async"
      className="absolute max-w-none"
      style={{
        width: `${100 / w}%`,
        left: `${50 - (clamp(detail.x, w) * 100) / w}%`,
        top: `${50 - (clamp(detail.y, h) * 100) / h}%`,
      }}
    />
  );
}

/** The whole painting in its box, or the camera moved onto one of its details. */
export function Focus({
  notice,
  detail,
  width,
  height,
  className,
}: {
  notice: Notice;
  detail?: Detail;
  /** The box, in px */
  width: number;
  height: number;
  className?: string;
}) {
  const fit = Math.min(width, height * notice.ratio);
  const image = { w: fit, h: fit / notice.ratio };
  const zoom = detail ? Math.min(width, height) / (detail.w * 1.25) / fit : 1;
  const x = clamp(detail?.x ?? 0.5, width / (image.w * zoom));
  const y = clamp(detail?.y ?? 0.5, height / (image.h * zoom));

  return (
    <div className={cn('relative overflow-hidden', className)} style={{ width, height }}>
      <img
        src={notice.image?.url}
        alt={notice.title}
        className="absolute top-0 left-0 max-w-none origin-top-left transition-transform duration-1000 ease-[cubic-bezier(.5,0,.2,1)]"
        style={
          {
            width: image.w,
            height: image.h,
            transform: `translate(${width / 2 - x * image.w * zoom}px, ${height / 2 - y * image.h * zoom}px) scale(${zoom})`,
          } as CSSProperties
        }
      />
    </div>
  );
}

/** The size of an element, for what is drawn in px. */
export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 390, height: 360 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: element.clientWidth, height: element.clientHeight }),
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref]);

  return size;
}

export function useIsClient() {
  const [client, setClient] = useState(false);
  useEffect(() => setClient(true), []);

  return client;
}

/** A drag along one axis. `onEnd` gets the distance; the element follows through `--drag`. */
export function useDrag(axis: 'x' | 'y', onEnd: (distance: number) => void) {
  const from = useRef<number | null>(null);
  const read = (event: React.PointerEvent) => (axis === 'x' ? event.clientX : event.clientY);

  return {
    style: { touchAction: axis === 'x' ? 'pan-y' : 'none' } as CSSProperties,
    // A mouse would drag the image away as a file
    onDragStart: (event: React.DragEvent) => event.preventDefault(),
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      from.current = read(event);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (from.current === null) return;
      const distance = read(event) - from.current;
      if (Math.abs(distance) > 6) event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = '';
      event.currentTarget.style.setProperty('--drag', String(distance));
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      if (from.current === null) return;
      const distance = read(event) - from.current;
      from.current = null;
      delete event.currentTarget.dataset.dragging;
      event.currentTarget.style.setProperty('--drag', '0');
      onEnd(distance);
    },
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) => {
      from.current = null;
      delete event.currentTarget.dataset.dragging;
      event.currentTarget.style.setProperty('--drag', '0');
    },
  };
}
