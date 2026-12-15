import type { Image } from '@/schemas/image/image';
import { PaintingDetailMark } from '../notice-marks';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { Extension } from '@tiptap/react';

export type DetailImage = Pick<Image, 'id' | 'url' | 'alt'>;

export const detailImagesKey = new PluginKey<ReadonlySet<string>>('detailImages');

/** In the editor, marks a detail whose image left the notice as broken: the writer edits or removes it. */
export const BrokenDetails = Extension.create({
  name: 'brokenDetails',
  addProseMirrorPlugins: () => [
    new Plugin<ReadonlySet<string>>({
      key: detailImagesKey,
      state: {
        init: () => new Set(),
        apply: (tr, imageIds) => tr.getMeta(detailImagesKey) ?? imageIds,
      },
      props: {
        decorations: state => {
          const imageIds = detailImagesKey.getState(state);
          const broken: Decoration[] = [];

          state.doc.descendants((node, pos) => {
            const mark = node.marks.find(({ type }) => type.name === PaintingDetailMark.name);

            if (mark && !imageIds?.has(mark.attrs.imageId as string))
              broken.push(
                Decoration.inline(pos, pos + node.nodeSize, {
                  class: 'text-destructive line-through',
                  title: 'Image retirée de la notice : modifiez ou retirez ce détail',
                }),
              );
          });

          return DecorationSet.create(state.doc, broken);
        },
      },
    }),
  ],
});
