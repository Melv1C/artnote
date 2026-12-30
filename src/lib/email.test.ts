import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { describe, expect, it, vi } from 'vite-plus/test';

const silentServer = createServer().listen(0, '127.0.0.1').unref();

await once(silentServer, 'listening');

const { port } = silentServer.address() as AddressInfo;

vi.stubEnv('BASE_URL', undefined);

vi.stubEnv('PRISMA_DATABASE_URL', 'postgresql://artnote:artnote@localhost:5432/artnote');

vi.stubEnv('RESEND_API_KEY', 're_test');

vi.stubEnv('RESEND_BASE_URL', `http://127.0.0.1:${port}`);

const { trySendLinkEmail } = await import('./email');

describe(trySendLinkEmail, () => {
  it('logs the email when Resend never answers', async () => {
    const log = vi.spyOn(console, 'error');

    await trySendLinkEmail(
      {
        to: 'reader@example.com',
        subject: 'Confirmez votre adresse',
        intro: 'Confirmez votre adresse.',
        action: 'Confirmer',
        url: 'https://artnote.test/confirmer',
        outro: 'Merci.',
      },
      200,
    );

    expect(log).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: expect.stringContaining('« Confirmez votre adresse »') }),
    );
  });
});
