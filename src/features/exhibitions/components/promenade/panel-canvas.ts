import {
  type Block,
  layoutPanel,
  type PanelLayout,
  type Word,
} from '@/features/exhibitions/lib/promenade/panel-layout';
import { ROOM_COLOURS, TITLE_SIGN } from '@/features/exhibitions/lib/promenade/room-size';

const SERIF = "'Newsreader Variable', Georgia, serif";
const DENSITY = 3;
const BLOCKS = 'p, h1, h2, h3, li, blockquote';

/** Loads the fonts of the panels. Without them, panels are set in Georgia. */
export async function loadPanelFonts() {
  return Promise.allSettled(
    ['400', 'italic 400', '500', '600'].map(async style =>
      document.fonts.load(`${style} 20px ${SERIF}`),
    ),
  );
}

function pen() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('No 2D canvas to set the panels on');
  }

  return { canvas, context };
}

/** A plain text, such as a title, as one block. */
export function plainBlock(text: string, size: number) {
  const font = `500 ${size}px ${SERIF}`;

  return {
    words: text
      .split(/\s+/u)
      .filter(Boolean)
      .map(word => [{ text: word, font }]),
    lineHeight: size * 1.15,
    gap: size * 0.35,
  } satisfies Block;
}

function listMarker(block: Element) {
  const item = block.closest('li');

  if (!item || (item !== block && item.querySelector(BLOCKS) !== block)) {
    return null;
  }

  return item.parentElement?.tagName === 'OL'
    ? `${[...item.parentElement.children].indexOf(item) + 1}.`
    : '•';
}

function readBlock(page: Document, block: Element, size: number) {
  const heading = block.tagName.startsWith('H');
  const px = heading ? size * 1.45 : size;
  const marker = listMarker(block);
  const words: Word[] = marker ? [[{ text: marker, font: `400 ${px}px ${SERIF}` }], []] : [[]];
  const walker = page.createTreeWalker(block, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const { parentElement: parent, textContent } = walker.currentNode;
    const raised = Boolean(parent?.closest('sup'));
    const italic = parent?.closest('em, i') ? 'italic ' : '';
    const weight = parent?.closest('strong, b') ? 600 : 400;
    const font = `${italic}${heading ? 500 : weight} ${raised ? px * 0.65 : px}px ${SERIF}`;

    // WARNING: ordinary spaces only, a no-break space keeps « and » with their word
    for (const [index, text] of (textContent ?? '').split(/[ \n\t]+/u).entries()) {
      if (index > 0) {
        words.push([]);
      }

      if (text) {
        words.at(-1)?.push({ text, font, raised });
      }
    }
  }

  return {
    words: words.filter(word => word.length > 0),
    lineHeight: px * (heading ? 1.15 : 1.42),
    gap: size * (heading ? 0.5 : 0.7),
  } satisfies Block;
}

/** The blocks of a rich text, without its footnotes. */
export function richTextBlocks(html: string, size: number) {
  const page = new DOMParser().parseFromString(html, 'text/html');

  for (const note of page.querySelectorAll('sup[id^="fnref:"], ol.footnotes')) {
    note.remove();
  }

  for (const lineBreak of page.querySelectorAll('br')) {
    lineBreak.replaceWith(' ');
  }

  return [...page.querySelectorAll(BLOCKS)]
    .filter(block => !block.querySelector(BLOCKS) && Boolean(block.textContent?.trim()))
    .map(block => readBlock(page, block, size));
}

/** Sets blocks on a panel, measured with the browser's fonts. */
export function setPanel(
  blocks: readonly Block[],
  options: { width: number; maxHeight: number; padding: number },
) {
  const { context } = pen();

  return layoutPanel(blocks, {
    ...options,
    measure: ({ text, font }) => {
      context.font = font;

      return context.measureText(text).width;
    },
  });
}

/** Sets the title above the door, as large as it fits. */
export function setTitle(title: string) {
  const { width, maxHeight } = TITLE_SIGN;

  const setAt = (size: number) =>
    setPanel([plainBlock(title, size)], { width, maxHeight, padding: 0 });

  const size = [48, 42, 35, 28].find(large => !setAt(large).cut);

  return setAt(size ?? 22);
}

/** Paints a set panel: on paper from `padding`, or, without padding, centred on nothing. */
export function paintPanel({ lines, height }: PanelLayout, width: number, padding = 0) {
  const { canvas, context } = pen();

  canvas.width = width * DENSITY;

  canvas.height = height * DENSITY;

  context.scale(DENSITY, DENSITY);

  if (padding > 0) {
    context.fillStyle = ROOM_COLOURS.paper;

    context.fillRect(0, 0, width, height);
  }

  context.fillStyle = ROOM_COLOURS.ink;

  for (const line of lines) {
    let x = padding || (width - line.width) / 2;

    for (const word of line.words) {
      for (const { text, font, raised } of word) {
        context.font = font;

        context.fillText(text, x, line.baseline - (raised === true ? 6 : 0));

        x += context.measureText(text).width;
      }

      context.font = word[0].font;

      x += context.measureText(' ').width;
    }
  }

  return canvas;
}
