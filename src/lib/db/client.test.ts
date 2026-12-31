import { once } from 'node:events';
import { createServer, type AddressInfo, type Socket } from 'node:net';

import { describe, expect, it } from 'vite-plus/test';

import { createPrismaClient } from './client';

const LIMITS = { connectMs: 200, queryMs: 200 };

const AUTHENTICATED_AND_READY = Buffer.from('R\0\0\0\u0008\0\0\0\0Z\0\0\0\u0005I', 'latin1');

const TRANSACTION_BEGUN = Buffer.from(
  '1\0\0\0\u00042\0\0\0\u0004n\0\0\0\u0004C\0\0\0\u000ABEGIN\0Z\0\0\0\u0005T',
  'latin1',
);

async function silentDatabase(onConnection: (socket: Socket) => void) {
  const server = createServer(onConnection).listen(0, '127.0.0.1').unref();

  await once(server, 'listening');

  const { port } = server.address() as AddressInfo;

  return createPrismaClient(`postgresql://artnote:artnote@127.0.0.1:${port}/artnote`, LIMITS);
}

const greet = (socket: Socket) => {
  socket.once('data', () => {
    socket.write(AUTHENTICATED_AND_READY);
  });
};

describe(createPrismaClient, () => {
  it('gives up on a database that never answers the connection', async () => {
    const prisma = await silentDatabase(socket => {
      socket.resume();
    });

    await expect(prisma.place.count()).rejects.toThrow(/timeout/u);
  });

  it('gives up on a database that goes silent during a query', async () => {
    const prisma = await silentDatabase(greet);

    await expect(prisma.place.count()).rejects.toThrow(/timeout/u);
  });

  it('drops the connection of a transaction that goes silent', async () => {
    const closed = Promise.withResolvers<string>();

    const prisma = await silentDatabase(socket => {
      greet(socket);

      socket.once('data', () => {
        socket.once('data', () => {
          socket.write(TRANSACTION_BEGUN);
        });
      });

      socket.once('close', () => closed.resolve('closed'));
    });

    await expect(prisma.$transaction(async tx => tx.place.count())).rejects.toThrow(/timeout/u);

    await expect(closed.promise).resolves.toBe('closed');
  });
});
