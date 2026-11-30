// Bekam Arraihan - Service Worker Killer & Cache Purge for Safari/WebKit
// This script immediately unregisters any existing service worker and purges caches.
// NO 'fetch' event listener is attached, so Safari/WebKit never intercepts network requests or triggers redirection errors.

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        if ('caches' in self) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
      } catch (e) {}

      try {
        await self.registration.unregister();
      } catch (e) {}

      try {
        const clients = await self.clients.matchAll({ type: 'window' });
        for (const client of clients) {
          client.navigate(client.url);
        }
      } catch (e) {}
    })()
  );
});
