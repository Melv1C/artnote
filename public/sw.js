self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', event => {
  const { title, body, image, url } = event.data?.json() ?? {};

  if (!title) return;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      image,
      icon: '/icon-192.png',
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const url = new URL(event.notification.data?.url ?? '/', self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });

      const open = windows.find(client => new URL(client.url).origin === self.location.origin);

      if (open) {
        try {
          await open.focus();

          await open.navigate(url);

          return;
        } catch (error) {
          console.warn('Focusing the open window failed:', error);
        }
      }

      await self.clients.openWindow(url);
    })(),
  );
});
