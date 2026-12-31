import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import type { ReaderExhibition } from '@/features/exhibitions/actions/reader-exhibition';
import { CONCLUSION, INTRODUCTION } from '@/features/exhibitions/lib/promenade/sections';

import { ExhibitionCover } from './exhibition-cover';
import { ExhibitionItemSection } from './exhibition-item';

/** An exhibition as a page to read from top to bottom. */
export function ExhibitionReading({ exhibition }: { exhibition: ReaderExhibition }) {
  return (
    <article className="page-width mx-auto max-w-3xl space-y-10 pt-6 pb-10 *:scroll-mt-14 md:pt-12">
      <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">
        {exhibition.title}
      </h1>

      <ExhibitionCover exhibition={exhibition} />

      {exhibition.startText && (
        <section id={INTRODUCTION} aria-label="Introduction">
          <RichTextViewer content={exhibition.startText} variant="reading" />
        </section>
      )}

      {exhibition.items.map(item => (
        <ExhibitionItemSection key={item.id} item={item} />
      ))}

      <div id={CONCLUSION} className="space-y-10">
        {exhibition.endText && (
          <section aria-label="Conclusion">
            <RichTextViewer content={exhibition.endText} variant="reading" />
          </section>
        )}

        {exhibition.bibliography && (
          <section aria-label="Bibliographie" className="space-y-2">
            <h2 className="font-serif text-2xl">Bibliographie</h2>
            <RichTextViewer content={exhibition.bibliography} variant="notes" />
          </section>
        )}
      </div>
    </article>
  );
}
