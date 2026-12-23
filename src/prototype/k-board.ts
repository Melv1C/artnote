/** PROTOTYPE, throwaway: sets a rich text on a wall panel. Sizes are in px of the reader's screen. */
const SERIF = "'Newsreader Variable', Georgia, serif";
const SHARP = 3;

interface Piece {
  text: string;
  font: string;
}

/** A word may change style half-way: « *L’Agneau*, » is one word in two pieces. */
type Word = Piece[];

interface Block {
  words: Word[];
  line: number;
  gap: number;
}

export const loadBoardFonts = () =>
  Promise.all(
    [`400 20px ${SERIF}`, `italic 400 20px ${SERIF}`, `600 20px ${SERIF}`].map(font =>
      document.fonts.load(font),
    ),
  );

const BLOCKS = 'p, h1, h2, h3, h4, li, blockquote';

function read(html: string, size: number, weight: number): Block[] {
  const page = new DOMParser().parseFromString(html, 'text/html');
  for (const extra of page.querySelectorAll('sup, ol.footnotes, figure, img')) extra.remove();

  return [...page.querySelectorAll(BLOCKS)]
    .filter(block => !block.querySelector(BLOCKS) && block.textContent?.trim())
    .map(block => {
      const heading = block.tagName.startsWith('H');
      const px = heading ? size * 1.45 : size;
      const words: Word[] = [[]];
      if (block.tagName === 'LI') words[0].push({ text: '•', font: `400 ${px}px ${SERIF}` });
      if (block.tagName === 'LI') words.push([]);
      const walker = page.createTreeWalker(block, NodeFilter.SHOW_TEXT);

      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement;
        const italic = parent?.closest('em, i') ? 'italic ' : '';
        const bold = heading ? 500 : parent?.closest('strong, b') ? 600 : weight;

        // Ordinary spaces only: a no-break space keeps « and » with their word
        for (const [index, text] of (walker.currentNode.textContent ?? '').split(/[ \n\t]+/).entries()) {
          if (index > 0) words.push([]);
          if (text) words.at(-1)?.push({ text, font: `${italic}${bold} ${px}px ${SERIF}` });
        }
      }

      return {
        words: words.filter(word => word.length > 0),
        line: heading ? px * 1.15 : px * 1.42,
        gap: heading ? size * 0.5 : size * 0.7,
      };
    });
}

export interface Board {
  canvas: HTMLCanvasElement;
  height: number;
  /** Whether the text goes on beyond the panel */
  cut: boolean;
}

export function drawBoard(
  html: string,
  {
    width,
    maxHeight,
    size,
    padding = 0,
    weight = 400,
    ink = '#241d33',
    paper,
    centred,
  }: {
    width: number;
    maxHeight: number;
    size: number;
    padding?: number;
    weight?: number;
    ink?: string;
    paper?: string;
    centred?: boolean;
  },
): Board {
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d')!;
  const room = width - padding * 2;
  const measure = ({ text, font }: Piece) => {
    pen.font = font;

    return pen.measureText(text).width;
  };
  const lines: { words: Word[]; y: number; width: number }[] = [];
  let y = padding;
  let cut = false;

  for (const { words, line, gap } of read(html, size, weight)) {
    const space = measure({ text: ' ', font: words[0][0].font });
    let row: Word[] = [];
    let used = 0;

    const push = () => {
      if (y + line > maxHeight - padding) cut = true;
      if (cut || row.length === 0) return;
      lines.push({ words: row, y: y + line * 0.74, width: used - space });
      y += line;
      row = [];
      used = 0;
    };

    for (const word of words) {
      const wide = word.reduce((sum, piece) => sum + measure(piece), 0);
      if (used + wide > room) push();
      if (cut) break;
      row.push(word);
      used += wide + space;
    }
    push();
    if (cut) break;
    y += gap;
  }

  const last = lines.at(-1)?.words.at(-1)?.at(-1);
  if (cut && last) last.text = `${last.text.replace(/[.,;:]$/, '')}…`;

  const height = Math.ceil((lines.at(-1)?.y ?? 0) + size * 0.45 + padding);
  canvas.width = width * SHARP;
  canvas.height = height * SHARP;
  pen.scale(SHARP, SHARP);
  if (paper) {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, width, height);
  }
  pen.fillStyle = ink;

  for (const { words, y: base, width: used } of lines) {
    let x = centred ? (width - used) / 2 : padding;

    for (const word of words) {
      for (const piece of word) {
        const wide = measure(piece);
        pen.fillText(piece.text, x, base);
        x += wide;
      }
      x += measure({ text: ' ', font: word[0].font });
    }
  }

  return { canvas, height, cut };
}
