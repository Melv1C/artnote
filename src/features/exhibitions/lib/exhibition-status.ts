import type { ExhibitionStatus } from '@/schemas/exhibition/status';

/** How the form and the list name each status. */
export const EXHIBITION_STATUS_LABEL: Record<ExhibitionStatus, string> = {
  DRAFT: 'Brouillon',
  PUBLISHED: 'Publiée',
};
