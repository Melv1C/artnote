globalThis.addEventListener('activate', event => {
  event.waitUntil(globalThis.clients.claim());
});

globalThis.addEventListener('push', event => {
  const { title, body, image, url } = event.data?.json() ?? {};

  if (!title) {
    return;
  }

  event.waitUntil(
    globalThis.registration.showNotification(title, {
      body,
      image,
      icon: '/icon-192.png',
      data: { url },
    }),
  );
});

globalThis.addEventListener('notificationclick', event => {
  event.notification.close();

  const url = new URL(event.notification.data?.url ?? '/', globalThis.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await globalThis.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      const open = windows.find(
        client => new URL(client.url).origin === globalThis.location.origin,
      );

      if (open) {
        try {
          await open.focus();

          await open.navigate(url);

          return;
        } catch (error) {
          console.warn('Focusing the open window failed:', error);
        }
      }

      await globalThis.clients.openWindow(url);
    })(),
  );
});
