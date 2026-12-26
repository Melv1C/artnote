import { artistNames } from '@/features/artworks/lib/artwork-display';
import {
  paintPanel,
  plainBlock,
  setPanel,
} from '@/features/exhibitions/components/promenade/panel-canvas';
import type { createHangings } from '@/features/exhibitions/components/promenade/room/hangings';
import { cartelDimensions } from '@/features/exhibitions/lib/hall/paintings';
import { CARTEL, type Hall, placeOnWall } from '@/features/exhibitions/lib/hall/plan';
import type { HallNotice } from '@/schemas/artwork/hall';

const TEXT = { width: 250, maxHeight: 900, padding: 16 };
const SCALE = CARTEL.width / TEXT.width;
const DOWN = -24;

function paintCartel({ title, creationYear, dimensions, artists }: HallNotice) {
  const lines = [
    { text: artistNames(artists), size: 17 },
    { text: title, size: 23 },
    { text: creationYear ?? '', size: 16 },
    { text: cartelDimensions(dimensions), size: 16 },
  ];

  const layout = setPanel(
    lines.filter(({ text }) => text.trim()).map(({ text, size }) => plainBlock(text, size)),
    TEXT,
  );

  return {
    image: paintPanel(layout, TEXT.width, TEXT.padding),
    height: layout.height * SCALE,
  };
}

/** Hangs each notice's painting and its cartel. Returns what a visitor can point at, by notice. */
export function hangNotices(
  hangings: ReturnType<typeof createHangings>,
  hall: Hall,
  notices: readonly HallNotice[],
) {
  const byId = new Map(notices.map(notice => [notice.id, notice]));

  return hall.paintings.flatMap(({ id, x, ahead, yaw, width, height }, index) => {
    const notice = byId.get(id);

    if (!notice) {
      return [];
    }

    const cartel = `cartel ${id}`;
    const { image, height: cartelHeight } = paintCartel(notice);
    const beside = placeOnWall({ x, ahead, yaw }, width / 2 + CARTEL.gap + CARTEL.width / 2);

    const painting = hangings.hang(
      { id, kind: 'painting', width, height, place: [x, 0, ahead], yaw },
      index,
    );

    const card = hangings.hang(
      {
        id: cartel,
        kind: 'panel',
        width: CARTEL.width,
        height: cartelHeight,
        place: [beside.x, DOWN, beside.ahead],
        yaw,
      },
      index,
    );

    hangings.show(cartel, image);

    return [
      { id, mesh: painting },
      { id, mesh: card },
    ];
  });
}
