import { buildFeed } from '@/features/artworks/actions/feed';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/feed.xml')({
  server: {
    handlers: {
      GET: async () =>
        new Response(await buildFeed(), { headers: { 'Content-Type': 'application/rss+xml' } }),
    },
  },
});
