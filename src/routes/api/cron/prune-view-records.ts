import { createFileRoute } from '@tanstack/react-router';

import { deleteUnusedImages } from '@/features/artworks/actions/image-cleanup';
import { measureImages } from '@/features/artworks/actions/image-sizes';
import { pruneViewRecords } from '@/features/artworks/actions/view-count';
import { cronHandler } from '@/lib/cron/route';

export const Route = createFileRoute('/api/cron/prune-view-records')({
  server: {
    handlers: {
      GET: cronHandler('Nightly cleanup', async () => ({
        deletedViewRecords: await pruneViewRecords(),
        deletedImages: await deleteUnusedImages(),
        measuredImages: await measureImages(),
      })),
    },
  },
});
