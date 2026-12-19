import { publishedWhere } from '@/features/artworks/lib/artwork-status';

/** The notice an item links to, as readers see it: none while the notice is not published. */
export const visibleNotice = <T extends { status: string; publishedAt: Date | null }>(
  notice: T | null,
) => (notice?.status === publishedWhere.status && notice.publishedAt ? notice : null);
