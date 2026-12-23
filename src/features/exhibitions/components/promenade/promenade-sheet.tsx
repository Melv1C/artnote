import { useRef, useState } from 'react';

import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui/drawer';
import { ExhibitionItemSection } from '@/features/exhibitions/components/exhibition-item';
import {
  BIBLIOGRAPHY,
  CONCLUSION,
  INTRODUCTION,
} from '@/features/exhibitions/lib/promenade/sections';
import { useIsMobile } from '@/hooks/use-mobile';
import type { Exhibition } from '@/schemas/exhibition/exhibition';

function SheetText({ exhibition, opened }: { exhibition: Exhibition; opened: string }) {
  const item = exhibition.items.find(({ id }) => id === opened);

  if (item) {
    return <ExhibitionItemSection item={{ ...item, id: `texte-${item.id}` }} />;
  }

  if (opened === BIBLIOGRAPHY) {
    return (
      <section className="space-y-2">
        <h2 className="font-serif text-2xl">Bibliographie</h2>
        <RichTextViewer content={exhibition.bibliography} variant="notes" />
      </section>
    );
  }

  return (
    <RichTextViewer
      content={opened === INTRODUCTION ? exhibition.startText : exhibition.endText}
      variant="reading"
    />
  );
}

function titleOf({ items, title }: Exhibition, opened: string | null) {
  const names = new Map([
    [INTRODUCTION, 'Introduction'],
    [CONCLUSION, 'Conclusion'],
    [BIBLIOGRAPHY, 'Bibliographie'],
  ]);

  return names.get(opened ?? '') ?? items.find(({ id }) => id === opened)?.title ?? title;
}

const DESCRIPTION = 'Le texte de l’exposition';

/**
 * The whole text of what hangs on the wall, over the promenade: a drawer on a phone, a dialog on a
 * wider screen. `opened` is its stop's id.
 */
export function PromenadeSheet({
  exhibition,
  opened,
  onClose,
}: {
  exhibition: Exhibition;
  opened: string | null;
  onClose: () => void;
}) {
  const isMobile = useIsMobile();
  const text = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(opened);

  if (opened !== null && opened !== shown) {
    setShown(opened);
  }

  if (shown === null) {
    return null;
  }

  const title = titleOf(exhibition, shown);
  const hasImage = exhibition.items.some(({ id, image }) => id === shown && image !== null);

  const focusText = (event: Event) => {
    event.preventDefault();

    text.current?.focus();
  };

  const onOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  if (isMobile) {
    return (
      <Drawer open={opened !== null} onOpenChange={onOpenChange}>
        <DrawerContent onOpenAutoFocus={focusText}>
          <DrawerTitle className="sr-only">{title}</DrawerTitle>
          <DrawerDescription className="sr-only">{DESCRIPTION}</DrawerDescription>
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
            <SheetText exhibition={exhibition} opened={shown} />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={opened !== null} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={focusText}
        wide={hasImage}
        className={hasImage ? 'p-0' : 'p-0 sm:max-w-2xl'}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{DESCRIPTION}</DialogDescription>
        <div
          ref={text}
          tabIndex={-1}
          className="max-h-sheet overflow-y-auto overscroll-contain rounded-2xl p-6 pr-14 outline-none"
        >
          <SheetText exhibition={exhibition} opened={shown} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
