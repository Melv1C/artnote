import type { Exhibition } from '@/schemas/exhibition/exhibition';
import type { ExhibitionEditorValues } from '@/schemas/exhibition/form';

/** What the form starts from: an exhibition, or the empty values of a new one. */
export const exhibitionEditorValues = (exhibition?: Exhibition) =>
  ({
    title: exhibition?.title ?? '',
    cover: exhibition?.cover ?? null,
    startText: exhibition?.startText ?? '',
    endText: exhibition?.endText ?? '',
    bibliography: exhibition?.bibliography ?? '',
    status: exhibition?.status ?? 'DRAFT',
    items:
      exhibition?.items.map(item => ({
        ...item,
        artists: item.artists.map(({ artist }) => artist),
      })) ?? [],
  }) satisfies ExhibitionEditorValues;
