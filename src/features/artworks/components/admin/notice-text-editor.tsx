import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { PaintingDetailMark } from '@/features/artworks/components/notice-marks';
import { TermMark } from '@/features/terms/components/term-mark';
import { TermButton } from '@/features/terms/components/term-palette';

import { BrokenDetails, type DetailImage } from './broken-details';
import { PaintingDetailButton } from './painting-detail-button';

const NOTICE_EXTENSIONS = [TermMark, PaintingDetailMark, BrokenDetails];

/** The notice's text: every formatting button, plus "Terme" and "Détail" on the notice's `images`. */
export function NoticeTextEditor({
  value,
  onChange,
  images,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  images: readonly DetailImage[];
}) {
  return (
    <RichTextEditor
      label="Notice"
      value={value}
      onChange={onChange}
      extensions={NOTICE_EXTENSIONS}
      tools={editor => [
        <TermButton key="terms" editor={editor} />,
        <PaintingDetailButton key="details" editor={editor} images={images} />,
      ]}
    />
  );
}
