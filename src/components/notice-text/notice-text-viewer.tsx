import { useState } from 'react';

import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { parseDetailRegion, type PaintingDetail } from '@/features/artworks/lib/painting-detail';
import { TERM_ID_ATTRIBUTE } from '@/features/terms/lib/term-ids';
import type { RenderedText } from '@/lib/text/render-rich-text';
import type { PublicTerm } from '@/schemas/term/term';

import './notice-marks.css';

/**
 * The text of a notice or of an exhibition's item for its reader: a glossary term opens its
 * definition, a detail calls `onOpenDetail`.
 */
export function NoticeTextViewer({
  content,
  terms,
  onOpenDetail,
  className,
}: {
  content: RenderedText;
  terms: readonly PublicTerm[];
  onOpenDetail: (detail: PaintingDetail) => void;
  className?: string;
}) {
  const [opened, setOpened] = useState<{ term: PublicTerm; element: HTMLElement } | null>(null);

  const toggleTerm = (target: EventTarget) => {
    const element =
      target instanceof Element
        ? target.closest<HTMLElement>(`[${TERM_ID_ATTRIBUTE}][role=button]`)
        : null;

    const term = terms.find(({ id }) => id === element?.getAttribute(TERM_ID_ATTRIBUTE));

    if (!element || !term) {
      return false;
    }

    setOpened(current => (current?.element === element ? null : { term, element }));

    return true;
  };

  const openDetail = (target: EventTarget) => {
    const element =
      target instanceof Element
        ? target.closest<HTMLElement>('[data-detail-image][role=button]')
        : null;

    const region = parseDetailRegion(element?.dataset.detailRegion);

    if (!element?.dataset.detailImage || !region) {
      return false;
    }

    element.focus();

    onOpenDetail({ imageId: element.dataset.detailImage, region, text: element.textContent ?? '' });

    return true;
  };

  const activate = (target: EventTarget) => toggleTerm(target) || openDetail(target);

  return (
    <div
      role="presentation"
      onClick={event => {
        activate(event.target);
      }}
      onKeyDown={event => {
        if ((event.key === 'Enter' || event.key === ' ') && activate(event.target)) {
          event.preventDefault();
        }
      }}
    >
      <RichTextViewer content={content} variant="reading" className={className} />
      {opened && (
        <Popover
          open
          onOpenChange={open => {
            if (!open) {
              setOpened(null);
            }
          }}
        >
          <PopoverAnchor virtualRef={{ current: opened.element }} />
          <PopoverContent
            aria-label={opened.term.label}
            onInteractOutside={event => {
              if (event.target instanceof Node && opened.element.contains(event.target)) {
                event.preventDefault();
              }
            }}
            onEscapeKeyDown={() => opened.element.focus()}
          >
            <p className="font-serif text-lg font-medium">{opened.term.label}</p>
            <p className="mt-1 text-sm/relaxed">{opened.term.definition}</p>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
