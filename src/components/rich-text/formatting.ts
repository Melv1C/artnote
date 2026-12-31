/**
 * The formatting a rich text field keeps. Every editor loads all of it, so saving never drops
 * formatting a stored text already has; `features` only chooses the toolbar's buttons. Undo and
 * redo are always there. A field adds its own marks and buttons through `extensions` and `tools`.
 */
export const ALL_FEATURES = [
  'headings',
  'bold',
  'italic',
  'underline',
  'strike',
  'superscript',
  'highlight',
  'alignment',
  'lists',
  'blockquote',
  'link',
  'footnotes',
] as const;

export type RichTextFeature = (typeof ALL_FEATURES)[number];

export const editorPresets = {
  /** References and links: no headings, footnotes or layout */
  bibliography: ['bold', 'italic', 'strike', 'lists', 'link'],
  /** An artist's life and work: emphasis, lists and links */
  biography: ['bold', 'italic', 'lists', 'link'],
} as const satisfies Record<string, readonly RichTextFeature[]>;

/** The levels of a text's headings: Tiptap gives them all one class, so their container styles them. */
export const headingsClass =
  '[&_:is(h1,h2,h3)]:font-bold [&_:is(h1,h2,h3)]:leading-tight [&_h1]:text-2xl [&_h1]:mt-6 [&_h1]:mb-4 [&_h2]:text-xl [&_h2]:mt-5 [&_h2]:mb-3 [&_h3]:text-lg [&_h3]:mt-4 [&_h3]:mb-2';
