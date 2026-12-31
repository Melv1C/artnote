import { useId } from 'react';

import type { RenderedText } from '@/lib/text/render-rich-text';
import { ownFootnotes, shortenAddressLinks } from '@/lib/text/rich-text-links';
import { cn } from '@/lib/utils';

import { headingsClass } from './formatting';

import './footnotes.css';

const VIEWER_VARIANTS = {
  default: '',
  reading: 'reading',
  'reading-sm': 'reading-sm',
  notes: 'reading reading-sm text-muted-foreground',
  caption: 'text-xs',
};

/** Rich text to read. The server renders and filters `content`, so it needs no editor. */
export function RichTextViewer({
  content,
  variant = 'default',
  className,
}: {
  content: RenderedText | null;
  /** The text's typography: `reading` for a notice, `notes` for its bibliography */
  variant?: keyof typeof VIEWER_VARIANTS;
  className?: string;
}) {
  const id = useId();

  if (!content) {
    return null;
  }

  return (
    <div className={cn('wrap-anywhere', VIEWER_VARIANTS[variant], className)}>
      <div
        className={cn('rich-text', headingsClass)}
        // oxlint-disable-next-line react/no-danger -- only renderRichText makes a RenderedText, through the editor's schema
        dangerouslySetInnerHTML={{ __html: ownFootnotes(shortenAddressLinks(content), id) }}
      />
    </div>
  );
}
