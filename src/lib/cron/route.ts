import '@tanstack/react-start/server-only';
import { env } from '@/lib/env/env';

import { isAuthorizedCronRequest } from './auth';

export const cronHandler =
  (name: string, job: () => Promise<Record<string, unknown>>) =>
  async ({ request }: { request: Request }) => {
    if (!isAuthorizedCronRequest(request, env.CRON_SECRET)) {
      console.warn(`Unauthorized ${name} cron request`);

      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startedAt = Date.now();

    try {
      const result = await job();

      const durationMs = Date.now() - startedAt;

      console.info(`${name} cron completed in ${durationMs}ms`, result);

      return Response.json({ ok: true, ...result, durationMs });
    } catch (error) {
      console.error(`${name} cron failed:`, error);

      return Response.json({ ok: false, error: 'Job failed' }, { status: 500 });
    }
  };
