/** PROTOTYPE, throwaway: the rooms of variant F, one per museum. */
import type { Notice } from './notices';
import { CM, createScene, DOOR, EYE, JAMB, KIND, STONE, TOP } from './scene';

export { CM, JAMB };
export const HALF = 220 * CM;

export interface Hung {
  notice: Notice;
  side: -1 | 1;
  /** Depth along the enfilade */
  at: number;
}

export interface Room {
  name: string;
  city: string;
  colour: string;
  from: number;
  to: number;
  hung: Hung[];
}

export function createMuseum(canvas: HTMLCanvasElement, rooms: Room[], redraw: () => void) {
  const scene = createScene(canvas, HALF, redraw);
  if (!scene) return { draw: () => {}, destroy: () => {} };
  const { add } = scene;

  /** Lines of text, 240 px wide in the room, drawn at four times that size. */
  const sign = (lines: { text: string; size: number; weight: number }[], ink: string, height: number) => {
    const board = document.createElement('canvas');
    board.width = 960;
    board.height = height * 4;
    const texture = scene.board(board);

    const paint = () => {
      const pen = board.getContext('2d');
      if (!pen) return;
      pen.clearRect(0, 0, board.width, board.height);
      pen.fillStyle = ink;
      pen.textAlign = 'center';
      let y = 0;

      for (const { text, size, weight } of lines) {
        pen.font = `${weight} ${size * 4}px 'Bricolage Grotesque', system-ui, sans-serif`;
        let row = '';

        for (const word of [...text.split(' '), '']) {
          const longer = row ? `${row} ${word}` : word;

          if (word === '' || pen.measureText(longer).width > 900) {
            y += size * 4.6 + (y > 0 && size < 17 ? 24 : 0);
            pen.fillText(row, 480, y);
            row = word;
          } else row = longer;
        }
      }

      scene.refill(texture, board);
    };

    paint();
    void document.fonts.load("600 40px 'Bricolage Grotesque'").then(paint);

    return texture;
  };

  add(KIND.flat, [-HALF * 5, -EYE, -1400], [HALF * 10, 0, 0], [0, 0, 1400], '#cfcabd');
  scene.doorway(-JAMB, STONE, rooms[0]?.colour ?? STONE, HALF * 4);
  add(KIND.text, [-120, 290, -JAMB - 1], [240, 0, 0], [0, -110, 0], '#ffffff',
    sign([{ text: 'ArtNote', size: 54, weight: 600 }, { text: 'La peinture dans tout son art', size: 16, weight: 400 }], '#26312e', 110));

  for (const [index, room] of rooms.entries()) {
    const start = index === 0 ? 0 : room.from;
    const next = rooms.at(index + 1);

    scene.box(start, room.to, room.colour);

    if (next) {
      scene.doorway(room.to, room.colour, next.colour);
      add(KIND.text, [-120, DOOR.top + 78, room.to - 1], [240, 0, 0], [0, -70, 0], '#ffffff',
        sign([{ text: next.name, size: 18, weight: 500 }], '#ffffff', 70));
    } else {
      add(KIND.wall, [-HALF, TOP, room.to], [HALF * 2, 0, 0], [0, -TOP - EYE, 0], room.colour);
      add(KIND.text, [-65, 25, room.to - 1], [130, 0, 0], [0, -38, 0], '#ffffff',
        sign([{ text: 'D’autres salles ouvriront bientôt', size: 20, weight: 500 }], '#ffffff', 70));
    }

    for (const { notice, side, at: z } of room.hung) {
      scene.hang(
        side,
        { y: -12, z },
        { w: notice.cm.w * CM, h: notice.cm.h * CM },
        scene.picture(notice.image?.url, notice.ratio),
      );
    }
  }

  return scene;
}
