import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  type LucideIcon,
  Quote,
  Strikethrough,
  Superscript,
  Underline,
} from 'lucide-react';

import type { RichTextFeature } from './formatting';

/** A button that turns the formatting `name` on or off. */
export interface ToggleButton {
  feature: RichTextFeature;
  name: string;
  title: string;
  icon: LucideIcon;
  toggle: (editor: Editor) => boolean;
}

export const MARK_BUTTONS: ToggleButton[] = [
  {
    feature: 'bold',
    name: 'bold',
    title: 'Gras',
    icon: Bold,
    toggle: editor => editor.chain().focus().toggleBold().run(),
  },
  {
    feature: 'italic',
    name: 'italic',
    title: 'Italique',
    icon: Italic,
    toggle: editor => editor.chain().focus().toggleItalic().run(),
  },
  {
    feature: 'underline',
    name: 'underline',
    title: 'Souligné',
    icon: Underline,
    toggle: editor => editor.chain().focus().toggleUnderline().run(),
  },
  {
    feature: 'strike',
    name: 'strike',
    title: 'Barré',
    icon: Strikethrough,
    toggle: editor => editor.chain().focus().toggleStrike().run(),
  },
  {
    feature: 'superscript',
    name: 'superscript',
    title: 'Exposant',
    icon: Superscript,
    toggle: editor => editor.chain().focus().toggleSuperscript().run(),
  },
];

export const BLOCK_BUTTONS: ToggleButton[] = [
  {
    feature: 'lists',
    name: 'bulletList',
    title: 'Liste à puces',
    icon: List,
    toggle: editor => editor.chain().focus().toggleBulletList().run(),
  },
  {
    feature: 'lists',
    name: 'orderedList',
    title: 'Liste numérotée',
    icon: ListOrdered,
    toggle: editor => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    feature: 'blockquote',
    name: 'blockquote',
    title: 'Citation',
    icon: Quote,
    toggle: editor => editor.chain().focus().toggleBlockquote().run(),
  },
];

export const ALIGNMENTS = [
  { value: 'left', title: 'Aligner à gauche', icon: AlignLeft },
  { value: 'center', title: 'Centrer', icon: AlignCenter },
  { value: 'right', title: 'Aligner à droite', icon: AlignRight },
  { value: 'justify', title: 'Justifier', icon: AlignJustify },
];
