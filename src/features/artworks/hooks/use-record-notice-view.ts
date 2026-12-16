import { useEffect } from 'react';

import { recordNoticeView } from '@/features/artworks/actions/artwork-mutations';
import { VIEW_DEDUPLICATION_WINDOW_MS } from '@/features/artworks/lib/view-count';

const lastRecordedAt = new Map<string, number>();

/** Count one public view of a notice when its page mounts, at most once per dedup window. */
export function useRecordNoticeView(artworkId: string) {
  useEffect(() => {
    const now = Date.now();

    if (now - (lastRecordedAt.get(artworkId) ?? 0) < VIEW_DEDUPLICATION_WINDOW_MS) {
      return;
    }

    lastRecordedAt.set(artworkId, now);

    void record(artworkId);
  }, [artworkId]);
}

async function record(artworkId: string) {
  try {
    await recordNoticeView({ data: artworkId });
  } catch (error) {
    lastRecordedAt.delete(artworkId);

    console.error('Recording notice view failed:', error);
  }
}
