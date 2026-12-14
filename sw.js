// Keep cache operations local to this game on shared GitHub Pages origins.
const prefix = 'fizz-lab:' + self.registration.scope + ':'
const cacheName = prefix + '12'
const root = new URL('./', self.registration.scope).href
const assets = [
  './', 'solver.js?v=optimal1', 'game.js?v=party1', 'puzzle.js?v=optimal1', 'water.js', 'flask.svg', 'celebration.webp', 'n.ttf',
  'app.webmanifest', 'icon64.png', 'icon180.png', 'icon192.png',
  'icon512.png', 'maskable.png'
].map(path => new URL(path, root).href)

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(root)) return
  const key = request.mode === 'navigate' ? root : request.url
  if (!assets.includes(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      const response = await fetch(request)
      if (response.ok && !response.redirected) {
        try { await cache.put(key, response.clone()) } catch {}
        return response
      }
      return (await cache.match(key)) || response
    } catch (error) {
      const saved = await cache.match(key)
      if (saved) return saved
      throw error
    }
  })())
})
