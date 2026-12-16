import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { TermButton } from '@/features/terms/components/term-palette';
import { TermMark } from '@/features/terms/components/term-mark';
import { PaintingDetailMark } from '@/features/artworks/components/notice-marks';
import { PaintingDetailButton } from './painting-detail-button';
import { BrokenDetails, type DetailImage } from './broken-details';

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
