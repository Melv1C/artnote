import type { Prisma } from '@/generated/prisma/client';
import { authorSelect } from '@/schemas/user/author';

// A notice's first artist, the one the artist sort uses
export const artistOrder = {
  artist: { lastName: 'asc' },
} satisfies Prisma.ArtworkArtistOrderByWithRelationInput;

export const artworkInclude = {
  place: true,
  artists: { include: { artist: true }, orderBy: artistOrder },
  // The writer's order, which the editor saves back; pages pick the main image (`mainImage`)
  images: { include: { image: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ArtworkInclude;

// Public reads expose only the writer's public profile, never the full user row
export const publicArtworkInclude = {
  ...artworkInclude,
  writer: { select: authorSelect },
} satisfies Prisma.ArtworkInclude;
