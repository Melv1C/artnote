import { PaintingDetailMark } from '@/components/notice-text/notice-marks';
import { RichTextEditor } from '@/components/rich-text/rich-text-editor';
import { TermMark } from '@/features/terms/components/term-mark';
import { TermButton } from '@/features/terms/components/term-palette';

import { BrokenDetails, type DetailImage } from './broken-details';
import { PaintingDetailButton } from './painting-detail-button';

const NOTICE_EXTENSIONS = [TermMark, PaintingDetailMark, BrokenDetails];

// WARNING: the detail mark excludes the term mark by name, so the schema needs it even when no term is read
const ITEM_EXTENSIONS = [
  TermMark.extend({ parseHTML: () => [] }),
  PaintingDetailMark,
  BrokenDetails,
];

/**
 * The text of a notice or of an exhibition's item: every formatting button, plus "Détail" on its
 * `images` and, in a notice, "Terme".
 */
export function NoticeTextEditor({
  label,
  value,
  onChange,
  images,
  withTerms = false,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  images: readonly DetailImage[];
  withTerms?: boolean;
}) {
  return (
    <RichTextEditor
      label={label}
      value={value}
      onChange={onChange}
      extensions={withTerms ? NOTICE_EXTENSIONS : ITEM_EXTENSIONS}
      tools={editor => [
        ...(withTerms ? [<TermButton key="terms" editor={editor} />] : []),
        <PaintingDetailButton key="details" editor={editor} images={images} />,
      ]}
    />
  );
}
