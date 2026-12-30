import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { describe, expect, it, vi } from 'vite-plus/test';

const PUBLIC_URL = 'https://files.artnote.test/artnote';
const LIMIT_MS = 200;

const silentServer = createServer().listen(0, '127.0.0.1').unref();

await once(silentServer, 'listening');

const { port } = silentServer.address() as AddressInfo;

vi.stubEnv('BASE_URL', undefined);

vi.stubEnv('PRISMA_DATABASE_URL', 'postgresql://artnote:artnote@localhost:5432/artnote');

vi.stubEnv('S3_ENDPOINT', `http://127.0.0.1:${port}`);

vi.stubEnv('S3_BUCKET', 'artnote');

vi.stubEnv('S3_ACCESS_KEY_ID', 'artnote');

vi.stubEnv('S3_SECRET_ACCESS_KEY', 'artnote-secret');

vi.stubEnv('S3_PUBLIC_URL', PUBLIC_URL);

const { deletePublicImage, measurePublicImage, uploadPublicImage } = await import('./upload');

describe('a storage that never answers', () => {
  it('fails an upload', async () => {
    const image = {
      bytes: new Uint8Array([1]),
      size: 1,
      mimeType: 'image/png',
      width: 1,
      height: 1,
    };

    await expect(uploadPublicImage('artworks/', image, LIMIT_MS)).rejects.toThrow(/aborted/u);
  });

  it('logs a deletion and reports it as failed', async () => {
    const log = vi.spyOn(console, 'error');
    const url = `${PUBLIC_URL}/artworks/deleted.png`;

    await expect(deletePublicImage('artworks/', url, LIMIT_MS)).resolves.toBe(false);

    expect(log).toHaveBeenLastCalledWith(
      'Failed to delete the image artworks/deleted.png',
      expect.any(Error),
    );
  });

  it('logs a measure and gives no size', async () => {
    const log = vi.spyOn(console, 'error');
    const url = `${PUBLIC_URL}/artworks/measured.png`;

    await expect(measurePublicImage('artworks/', url, LIMIT_MS)).resolves.toBeNull();

    expect(log).toHaveBeenLastCalledWith(
      'Failed to measure the image artworks/measured.png',
      expect.any(Error),
    );
  });

  it('logs a measure whose file stops arriving', async () => {
    const log = vi.spyOn(console, 'error');
    const url = `${PUBLIC_URL}/artworks/cut.png`;

    silentServer.once('request', (_request, response) => {
      response.writeHead(200, { 'Content-Length': '1000' }).write('x');
    });

    await expect(measurePublicImage('artworks/', url, LIMIT_MS)).resolves.toBeNull();

    expect(log).toHaveBeenLastCalledWith(
      'Failed to measure the image artworks/cut.png',
      expect.any(Error),
    );
  });
});
