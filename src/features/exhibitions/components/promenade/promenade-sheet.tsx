import { useState } from 'react';

import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import type { ReaderExhibition } from '@/features/exhibitions/actions/reader-exhibition';
import { ExhibitionItemSection } from '@/features/exhibitions/components/exhibition-item';
import { ReadingSheet } from '@/features/exhibitions/components/reading-sheet';
import {
  BIBLIOGRAPHY,
  CONCLUSION,
  INTRODUCTION,
} from '@/features/exhibitions/lib/promenade/sections';

function SheetText({ exhibition, opened }: { exhibition: ReaderExhibition; opened: string }) {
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

function titleOf({ items, title }: ReaderExhibition, opened: string | null) {
  const names = new Map([
    [INTRODUCTION, 'Introduction'],
    [CONCLUSION, 'Conclusion'],
    [BIBLIOGRAPHY, 'Bibliographie'],
  ]);

  return names.get(opened ?? '') ?? items.find(({ id }) => id === opened)?.title ?? title;
}

/**
 * The whole text of what hangs on the wall, over the promenade. `opened` is its stop's id.
 */
export function PromenadeSheet({
  exhibition,
  opened,
  onClose,
}: {
  exhibition: ReaderExhibition;
  opened: string | null;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(opened);

  if (opened !== null && opened !== shown) {
    setShown(opened);
  }

  if (shown === null) {
    return null;
  }

  const title = titleOf(exhibition, shown);
  const hasImage = exhibition.items.some(({ id, image }) => id === shown && image !== null);

  return (
    <ReadingSheet
      title={title}
      description="Le texte de l’exposition"
      open={opened !== null}
      wide={hasImage}
      onClose={onClose}
    >
      <SheetText exhibition={exhibition} opened={shown} />
    </ReadingSheet>
  );
}
