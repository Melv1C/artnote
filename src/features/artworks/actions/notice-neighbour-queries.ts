import { createServerFn } from '@tanstack/react-start';

import { publishedWhere } from '@/features/artworks/lib/artwork-status';
import { NoticeNeighboursSchema, neighbours } from '@/features/artworks/lib/neighbours';
import { prisma } from '@/lib/db/prisma';
import { z } from '@/lib/zod';

import { noticesWhere, rankNotices } from './notice-order';

const NeighbourSchema = z.object({
  id: z.string(),
  title: z.string(),
  item: z.string().optional(),
});

const NoticeNeighboursResultSchema = z.object({
  exhibitionId: z.string().optional(),
  previous: NeighbourSchema.optional(),
  next: NeighbourSchema.optional(),
});

export type NoticeNeighbours = z.infer<typeof NoticeNeighboursResultSchema>;

const findExhibition = async (item: string, artworkId: string) =>
  prisma.exhibition.findFirst({
    where: { status: 'PUBLISHED', items: { some: { id: item, artworkId } } },
    select: {
      id: true,
      items: {
        where: { artwork: publishedWhere },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, artwork: { select: { id: true, title: true } } },
      },
    },
  });

/**
 * The notices before and after one, in the exhibition or the list the reader came from.
 * `exhibitionId` is set while that exhibition still links to the notice.
 */
export const fetchNoticeNeighbours = createServerFn({ method: 'GET' })
  .validator(NoticeNeighboursSchema)
  .handler(async ({ data: { artworkId, item, ...filters } }) => {
    const exhibition = item === undefined ? null : await findExhibition(item, artworkId);

    if (exhibition) {
      const entries = exhibition.items.flatMap(({ id, artwork }) =>
        artwork ? { ...artwork, item: id } : [],
      );

      return NoticeNeighboursResultSchema.parse({
        exhibitionId: exhibition.id,
        ...neighbours(
          entries,
          entries.findIndex(entry => entry.item === item),
        ),
      });
    }

    const notices = await rankNotices(await noticesWhere(filters), filters);

    return NoticeNeighboursResultSchema.parse(
      neighbours(
        notices,
        notices.findIndex(({ id }) => id === artworkId),
      ),
    );
  });
