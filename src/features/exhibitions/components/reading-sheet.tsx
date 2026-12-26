import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';

/** A text to read over a 3D room: a drawer on a phone, a dialog on a wider screen. */
export function ReadingSheet({
  title,
  description,
  open,
  wide,
  onClose,
  children,
}: {
  title: string;
  description: string;
  open: boolean;
  /** Room for a painting beside its text */
  wide: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const text = useRef<HTMLDivElement>(null);

  const focusText = (event: Event) => {
    event.preventDefault();

    text.current?.focus();
  };

  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      onClose();
    }
  };

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent onOpenAutoFocus={focusText}>
          <DrawerTitle className="sr-only">{title}</DrawerTitle>
          <DrawerDescription className="sr-only">{description}</DrawerDescription>
          <div className="sr-only self-center focus-within:not-sr-only">
            <DrawerClose asChild>
              <Button variant="outline" size="sm" className="mt-2">
                Fermer
              </Button>
            </DrawerClose>
          </div>
          <div
            ref={text}
            tabIndex={-1}
            className="mt-4 overflow-y-auto overscroll-contain px-4 pb-10 outline-none sm:px-6"
          >
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={focusText}
        wide={wide}
        className={wide ? 'p-0' : 'p-0 sm:max-w-2xl'}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <div
          ref={text}
          tabIndex={-1}
          className="max-h-sheet overflow-y-auto overscroll-contain rounded-2xl p-6 pr-14 outline-none"
        >
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
