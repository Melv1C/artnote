import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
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

/** The whole text of what hangs on the wall, over the promenade. `opened` is its stop's id. */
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

  return (
    <Sheet
      open={opened !== null}
      onOpenChange={open => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className="max-h-svh overflow-y-auto overscroll-contain px-4 pt-14 pb-10 max-md:max-h-sheet sm:max-w-xl sm:px-6"
      >
        <SheetTitle className="sr-only">{titleOf(exhibition, opened)}</SheetTitle>
        <SheetDescription className="sr-only">Le texte de l’exposition</SheetDescription>
        {opened !== null && <SheetText exhibition={exhibition} opened={opened} />}
      </SheetContent>
    </Sheet>
  );
}
