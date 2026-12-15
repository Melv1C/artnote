import type { Prisma } from '@/generated/prisma/client';
import { authorSelect } from '@/schemas/user/author';

export const artistOrder = {
  artist: { lastName: 'asc' },
} satisfies Prisma.ArtworkArtistOrderByWithRelationInput;

export const artworkInclude = {
  place: true,
  artists: { include: { artist: true }, orderBy: artistOrder },
  images: { include: { image: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ArtworkInclude;

export const publicArtworkInclude = {
  ...artworkInclude,
  writer: { select: authorSelect },
} satisfies Prisma.ArtworkInclude;
