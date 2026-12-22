const prefix = 'timer-' + self.registration.scope + '-'
const previousPrefix = 'timerplus-' + self.registration.scope + '-'
const cacheName = prefix + version
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files))),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if ((name.startsWith(prefix) || name.startsWith(previousPrefix)) && name !== cacheName)
          await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      return (
        (await cache.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true })) ||
        fetch(req)
      )
    })(),
  )
})
