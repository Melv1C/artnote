import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import type { RenderedText } from '@/lib/text/render-rich-text';

/** The legend of an image, then its source. */
export function ImageCredits({
  legend,
  source,
}: {
  legend?: RenderedText | null;
  source?: RenderedText | null;
}) {
  return (
    <>
      {legend && <RichTextViewer content={legend} variant="reading-sm" />}
      {source && (
        <div className="text-xs [&_div]:inline [&_p]:inline">
          <span className="font-medium text-foreground/80">Source : </span>
          <RichTextViewer content={source} variant="caption" />
        </div>
      )}
    </>
  );
}
