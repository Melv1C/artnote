import type { Artwork } from '@/schemas/artwork/artwork';
import type { ArtworkEditorValues } from '@/schemas/artwork/form';
import { ArtworkStatusSchema } from '@/schemas/enums';

const NEW_NOTICE = {
  title: '',
  creationYear: null,
  medium: null,
  dimensions: null,
  notice: null,
  sources: null,
  status: ArtworkStatusSchema.enum.DRAFT,
  images: [],
  artists: [],
  place: null,
} satisfies ArtworkEditorValues;

export const editorValues = (artwork?: Artwork) =>
  artwork
    ? ({
        title: artwork.title,
        creationYear: artwork.creationYear,
        medium: artwork.medium,
        dimensions: artwork.dimensions,
        notice: artwork.notice,
        sources: artwork.sources,
        status: artwork.status,
        images: artwork.images,
        artists: artwork.artists.map(credit => credit.artist),
        place: artwork.place,
      } satisfies ArtworkEditorValues)
    : NEW_NOTICE;
