interface Piece {
  text: string;
  font: string;
  /** Superscript: « XVIe » */
  raised?: boolean;
}

/** A word may change style half-way: « Agneau, » in italics but for its comma is two pieces. */
export type Word = Piece[];

export interface Block {
  words: Word[];
  lineHeight: number;
  gap: number;
}

interface Line {
  words: Word[];
  baseline: number;
  width: number;
}

function shorten(line: Line | undefined) {
  const last = line?.words.at(-1)?.at(-1);

  if (last) {
    last.text = `${last.text.replace(/[.,;:]$/u, '')}…`;
  }
}

function breakLines(
  words: readonly Word[],
  { room, space, widthOf }: { room: number; space: number; widthOf: (word: Word) => number },
) {
  const rows: { words: Word[]; width: number }[] = [];

  for (const word of words) {
    const width = widthOf(word);
    const row = rows.at(-1);

    if (row && row.width + space + width <= room) {
      row.words.push(word);

      row.width += space + width;
    } else {
      rows.push({ words: [word], width });
    }
  }

  return rows;
}

/** Sets a text on a wall panel, in lines. `cut` when it goes on beyond `maxHeight`. */
export function layoutPanel(
  blocks: readonly Block[],
  {
    width,
    maxHeight,
    padding,
    measure,
  }: { width: number; maxHeight: number; padding: number; measure: (piece: Piece) => number },
) {
  const lines: Line[] = [];
  let y = padding;
  let bottom = padding;
  const room = width - padding * 2;

  const done = (cut: boolean) => ({ lines, height: Math.ceil(bottom + padding), cut });

  for (const { words, lineHeight, gap } of blocks) {
    const widthOf = (word: Word) => word.reduce((sum, piece) => sum + measure(piece), 0);
    const space = measure({ text: ' ', font: words[0][0].font });

    for (const row of breakLines(words, { room, space, widthOf })) {
      if (y + lineHeight > maxHeight - padding) {
        shorten(lines.at(-1));

        return done(true);
      }

      lines.push({ ...row, baseline: y + lineHeight * 0.74 });

      y += lineHeight;

      bottom = y;
    }

    y += gap;
  }

  return done(false);
}

export type PanelLayout = ReturnType<typeof layoutPanel>;
