import { ArtworkStatusSchema, type ArtworkStatus } from '@/schemas/enums';

import { ARTWORK_STATUS } from './artwork-status';

interface StatusView {
  id: 'current' | ArtworkStatus;
  label: string;
  statuses: ArtworkStatus[];
}

/**
 * The status tabs above the list: what the writer is working on (the default, archives set aside
 * until asked for), then each status.
 */
export const ARTWORK_STATUS_VIEWS: StatusView[] = [
  { id: 'current', label: 'En cours', statuses: ['DRAFT', 'PUBLISHED'] },
  ...ArtworkStatusSchema.options.map(status => ({
    id: status,
    label: ARTWORK_STATUS[status].plural,
    statuses: [status],
  })),
];

export type ArtworkStatusView = StatusView['id'];

/** Whether a notice shows under a status tab. */
export function inStatusView(view: ArtworkStatusView, status: ArtworkStatus) {
  return Boolean(ARTWORK_STATUS_VIEWS.find(({ id }) => id === view)?.statuses.includes(status));
}
