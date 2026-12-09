import { deleteUnusedImages } from '@/features/artworks/actions/image-cleanup';
import { pruneViewRecords } from '@/features/artworks/actions/view-count';
import { cronHandler } from '@/lib/cron-route';
import { createFileRoute } from '@tanstack/react-router';

// Called nightly by a Dokploy schedule (README, Deployments). It also deletes unused images.
export const Route = createFileRoute('/api/cron/prune-view-records')({
  server: {
    handlers: {
      GET: cronHandler('Nightly cleanup', async () => ({
        deletedViewRecords: await pruneViewRecords(),
        deletedImages: await deleteUnusedImages(),
      })),
    },
  },
});
