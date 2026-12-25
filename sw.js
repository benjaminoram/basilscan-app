// Basil Scan service worker: network first, so a new build is picked up on the next visit; the copy kept here serves when there is no network.
const VERSION = 'basilscan-s004',
  FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event =>
  event.waitUntil(
    caches
      .open(VERSION)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  )
);
self.addEventListener('activate', event =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('basilscan-') && key !== VERSION) await caches.delete(key);
      await self.clients.claim();
    })()
  )
);
self.addEventListener('fetch', event => {
  const {request} = event,
    url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      try {
        const answer = await fetch(request, {cache: 'no-cache'});
        if (answer.ok && answer.type === 'basic') cache.put(request, answer.clone()).catch(() => {});
        return answer;
      } catch {
        return (
          (await cache.match(request, {ignoreSearch: true})) ||
          (request.mode === 'navigate' && (await cache.match('./index.html'))) ||
          Response.error()
        );
      }
    })()
  );
});
