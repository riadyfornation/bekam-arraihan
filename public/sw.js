// Service Worker Self-Healing & Cleanup for WebKit/Safari "Response served by service worker has redirections" fix
const CLEAN_VERSION = 'bekam-sw-cleanup-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          console.log('[SW Cleanup] Deleting old cache:', key);
          return caches.delete(key);
        })
      );
    }).then(() => {
      // Unregister this service worker to eliminate Safari redirection errors permanently
      return self.registration.unregister();
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Pass-through: DO NOT call event.respondWith() on any requests.
// This allows Safari and all browsers to handle all document navigations and redirects natively without throwing WebKit redirection errors.
self.addEventListener('fetch', (event) => {
  return;
});
