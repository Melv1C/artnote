import { Button } from '@/components/ui/button';
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { ArtworkImage } from '@/schemas/artwork-image';
import { fitDetail, type PaintingDetail } from '../lib/painting-detail';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  type ReactZoomPanPinchContentRef,
  TransformComponent,
  TransformWrapper,
} from 'react-zoom-pan-pinch';

interface ArtworkImageViewerProps {
  title: string;
  images: ArtworkImage[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startIndex: number;
  /** A detail of the image at `startIndex` to open zoomed on, with its passage as caption */
  detail?: PaintingDetail;
}

// The zoom a reader always has; a sharper image allows more, up to one image pixel per screen pixel
const MAX_SCALE = 6;
const maxScaleOf = (image: HTMLImageElement) =>
  Math.max(MAX_SCALE, image.naturalWidth / image.offsetWidth);
// The space a detail keeps from the viewer's controls
const GAP = 8;

/**
 * Full-screen viewer: the paintings on black, pinch or double-tap to zoom, swipe between images.
 */
export function ArtworkImageViewer({
  title,
  images,
  open,
  onOpenChange,
  startIndex,
  detail,
}: ArtworkImageViewerProps) {
  const [api, setApi] = useState<CarouselApi>();
  // The element that opened the viewer, which gets the focus back when it closes
  const opener = useRef<HTMLElement | null>(null);
  // The controls a detail must not hide
  const topBar = useRef<HTMLDivElement>(null);
  const captionBox = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(startIndex);
  // Zoomed in, a drag pans the image; at rest, it swipes to the next one
  const [zoomed, setZoomed] = useState(false);
  // Each slide keeps its own zoom: reset the ones left behind
  const zoomers = useRef<(ReactZoomPanPinchContentRef | null)[]>([]);
  // The detail's caption shows until the reader zooms away from it or swipes away
  const [captionClosed, setCaptionClosed] = useState(false);
  const detailScale = useRef(0);
  const [maxScales, setMaxScales] = useState<Record<number, number>>({});
  const caption = detail && !captionClosed ? detail.text : null;
  // While the caption shows, a drag and the arrow keys still move to another image
  const panning = zoomed && !caption;

  // Opening, or opening on another image, starts from that image with its caption
  const [shown, setShown] = useState({ open, startIndex });
  if (shown.open !== open || shown.startIndex !== startIndex) {
    setShown({ open, startIndex });
    if (open) setIndex(startIndex);
    setCaptionClosed(false);
  }

  useEffect(() => {
    if (!open) detailScale.current = 0;
  }, [open]);

  // Once the detail's image has its size on screen, zoom so its rectangle fits, centred
  const fitToDetail = (i: number, image: HTMLImageElement, maxScale: number) => {
    const zoomer = zoomers.current[i];
    const screen = zoomer?.instance.wrapperComponent;
    if (!detail || i !== startIndex || !zoomer || !screen) return;
    // Rects in the screen's own pixels, unrounded (a zoom multiplies a rounding error) and
    // without the dialog's opening animation, which scales them
    const frame = screen.getBoundingClientRect();
    const k = frame.width / screen.offsetWidth;
    const local = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return {
        left: (rect.left - frame.left) / k,
        top: (rect.top - frame.top) / k,
        right: (rect.right - frame.left) / k,
        bottom: (rect.bottom - frame.top) / k,
        width: rect.width / k,
        height: rect.height / k,
      };
    };
    const size = { width: screen.offsetWidth, height: screen.offsetHeight };
    // Without other images, no arrows: the detail may reach the screen's sides
    const left = previous.current ? local(previous.current).right + GAP : 0;
    const right = next.current ? local(next.current).left - GAP : size.width;
    const top = (topBar.current ? local(topBar.current).bottom : 0) + GAP;
    const bottom = (captionBox.current ? local(captionBox.current).top : size.height) - GAP;
    const fit = fitDetail(
      detail.region,
      local(image),
      { left, top, width: right - left, height: bottom - top },
      size,
      maxScale,
    );
    detailScale.current = fit.scale;
    void zoomer.setTransform(fit.x, fit.y, fit.scale, 0);
  };

  const showWholeWork = () => {
    setCaptionClosed(true);
    void zoomers.current[index]?.resetTransform();
  };

  useEffect(() => {
    api?.reInit({ watchDrag: !panning });
  }, [api, panning]);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const selected = api.selectedScrollSnap();
      setIndex(selected);
      setZoomed(false);
      setCaptionClosed(true);
      zoomers.current.forEach((zoomer, i) => {
        if (i !== selected) void zoomer?.resetTransform(0);
      });
    };
    api.on('select', onSelect);
    return () => {
      api.off('select', onSelect);
    };
  }, [api]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="inset-0 top-0 left-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-none bg-black p-0 text-white sm:max-w-none"
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement as HTMLElement | null;
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          opener.current?.focus();
        }}
        onKeyDown={event => {
          if (panning) return;
          if (event.key === 'ArrowLeft') api?.scrollPrev();
          if (event.key === 'ArrowRight') api?.scrollNext();
        }}
      >
        <DialogTitle className="sr-only">Images de {title}</DialogTitle>

        <div
          ref={topBar}
          className="pt-safe px-safe absolute inset-x-0 top-0 z-50 bg-gradient-to-b from-black/70 to-transparent"
        >
          <div className="flex h-14 items-center justify-between px-3">
            <p className="work-title truncate pl-1 text-base text-white/90">{title}</p>
            <div className="flex items-center gap-3">
              {images.length > 1 && (
                <span className="text-sm text-white/70 tabular-nums">
                  {index + 1} / {images.length}
                </span>
              )}
              <DialogClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-white hover:bg-white/15 hover:text-white"
                >
                  <X className="size-6" />
                  <span className="sr-only">Fermer</span>
                </Button>
              </DialogClose>
            </div>
          </div>
        </div>

        <Carousel
          setApi={setApi}
          className="h-full w-full"
          opts={{ align: 'center', loop: images.length > 1, startIndex }}
        >
          <CarouselContent className="ml-0 h-dvh">
            {images.map((attachment, i) => (
              <CarouselItem key={attachment.imageId} className="h-full pl-0">
                {/* No centerOnInit: the content already fills the screen, and its late re-centring
                    undid a detail's zoom when the image had loaded first */}
                <TransformWrapper
                  initialScale={1}
                  minScale={1}
                  maxScale={maxScales[i] ?? MAX_SCALE}
                  wheel={{ step: 0.15 }}
                  doubleClick={{ mode: 'toggle', step: 1.5 }}
                  ref={zoomer => {
                    zoomers.current[i] = zoomer;
                  }}
                  panning={{ disabled: !panning }}
                  onTransform={(_, state) => {
                    // Only the image in view decides whether a drag pans or swipes
                    if (i !== index) return;
                    setZoomed(state.scale > 1.01);
                    if (detailScale.current && Math.abs(state.scale - detailScale.current) > 0.01)
                      setCaptionClosed(true);
                  }}
                >
                  {({ zoomIn, zoomOut, resetTransform }) => (
                    <div className="relative flex h-full w-full flex-col">
                      <TransformComponent
                        wrapperStyle={{ width: '100%', height: '100%', touchAction: 'none' }}
                        contentStyle={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={attachment.image.url}
                          alt={attachment.image.alt || title}
                          className="max-h-[calc(100dvh-8rem)] max-w-full object-contain"
                          loading={i === startIndex ? 'eager' : 'lazy'}
                          draggable={false}
                          decoding="async"
                          onLoad={event => {
                            const maxScale = maxScaleOf(event.currentTarget);
                            setMaxScales(scales => ({ ...scales, [i]: maxScale }));
                            fitToDetail(i, event.currentTarget, maxScale);
                          }}
                        />
                      </TransformComponent>

                      <div className="pb-safe absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/70 to-transparent pt-10">
                        <div className="mb-4 flex gap-1 rounded-full bg-white/10 p-1 backdrop-blur-md">
                          <ZoomButton label="Dézoomer" onClick={() => zoomOut()}>
                            <Minus className="size-5" />
                          </ZoomButton>
                          <ZoomButton label="Ajuster à l’écran" onClick={() => resetTransform()}>
                            <RotateCcw className="size-5" />
                          </ZoomButton>
                          <ZoomButton label="Zoomer" onClick={() => zoomIn()}>
                            <Plus className="size-5" />
                          </ZoomButton>
                        </div>
                      </div>
                    </div>
                  )}
                </TransformWrapper>
              </CarouselItem>
            ))}
          </CarouselContent>

          {caption && (
            <div
              ref={captionBox}
              className="absolute inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 text-center"
            >
              <p className="max-w-prose rounded-lg bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur-md">
                Détail : {caption}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={showWholeWork}
                className="rounded-full border-white/30 bg-black/60 text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
              >
                Voir l’œuvre entière
              </Button>
            </div>
          )}

          {images.length > 1 && (
            <>
              <CarouselPrevious
                ref={previous}
                className="left-2 size-11 border-none bg-white/15 text-white hover:bg-white/30 hover:text-white md:left-4"
              />
              <CarouselNext
                ref={next}
                className="right-2 size-11 border-none bg-white/15 text-white hover:bg-white/30 hover:text-white md:right-4"
              />
            </>
          )}
        </Carousel>
      </DialogContent>
    </Dialog>
  );
}

function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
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
