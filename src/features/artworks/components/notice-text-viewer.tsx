import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { RichTextViewer } from '@/components/ui/rich-text-editor';
import { TERM_ID_ATTRIBUTE } from '@/features/terms/lib/term-ids';
import type { PublicTerm } from '@/schemas/term/term';
import { useMemo, useState } from 'react';
import { parseDetailRegion, type PaintingDetail } from '../lib/painting-detail';
import { readerNoticeMarks } from './notice-marks';

/**
 * A notice's text for its reader: a glossary term opens its definition, a detail on one of
 * `imageIds` calls `onOpenDetail`.
 */
export function NoticeTextViewer({
  content,
  terms,
  imageIds,
  onOpenDetail,
  className,
}: {
  content: string;
  terms: readonly PublicTerm[];
  imageIds: readonly string[];
  onOpenDetail: (detail: PaintingDetail) => void;
  className?: string;
}) {
  const termIdList = terms.map(({ id }) => id).join();
  const imageIdList = imageIds.join();
  const extensions = useMemo(
    () => readerNoticeMarks(new Set(termIdList.split(',')), new Set(imageIdList.split(','))),
    [termIdList, imageIdList],
  );
  const [opened, setOpened] = useState<{ term: PublicTerm; element: HTMLElement } | null>(null);

  // Opens or closes the definition of the term mark at `target`, if there is one
  const toggleTerm = (target: EventTarget) => {
    const element =
      target instanceof Element
        ? target.closest<HTMLElement>(`[${TERM_ID_ATTRIBUTE}][role=button]`)
        : null;
    const term = terms.find(({ id }) => id === element?.getAttribute(TERM_ID_ATTRIBUTE));
    if (!element || !term) return false;
    setOpened(current => (current?.element === element ? null : { term, element }));
    return true;
  };

  // Opens the detail mark at `target`, if there is one
  const openDetail = (target: EventTarget) => {
    const element =
      target instanceof Element
        ? target.closest<HTMLElement>('[data-detail-image][role=button]')
        : null;
    const region = parseDetailRegion(element?.dataset.detailRegion);
    if (!element?.dataset.detailImage || !region) return false;
    // A click leaves the focus elsewhere: the viewer gives it back to the passage on closing
    element.focus();
    onOpenDetail({ imageId: element.dataset.detailImage, region, text: element.textContent ?? '' });
    return true;
  };
  const activate = (target: EventTarget) => toggleTerm(target) || openDetail(target);

  return (
    <div
      onClick={event => activate(event.target)}
      onKeyDown={event => {
        if ((event.key === 'Enter' || event.key === ' ') && activate(event.target))
          event.preventDefault();
      }}
    >
      <RichTextViewer content={content} extensions={extensions} className={className} />
      {opened && (
        <Popover open onOpenChange={open => !open && setOpened(null)}>
          <PopoverAnchor virtualRef={{ current: opened.element }} />
          <PopoverContent
            aria-label={opened.term.label}
            // A tap on the open term closes it through its own click
            onInteractOutside={event => {
              if (opened.element.contains(event.target as Node)) event.preventDefault();
            }}
            onEscapeKeyDown={() => opened.element.focus()}
          >
            <p className="font-serif text-lg font-medium">{opened.term.label}</p>
            <p className="mt-1 text-sm leading-relaxed">{opened.term.definition}</p>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
