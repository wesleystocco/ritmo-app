/* Service worker do RITMO: deixa o app instalável, funciona offline
   e liga os botões da notificação (Começar / Adiar / Hoje não) ao app. */
const CACHE = 'ritmo-v5'
self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon.svg'])).catch(() => {}))
})
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  // rede primeiro, cache como reserva (para abrir sem internet)
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
    return res
  }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('/') : Response.error()))))
})
self.addEventListener('notificationclick', e => {
  const acao = e.action || 'abrir', data = e.notification.data || {}
  e.notification.close()
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const msg = { tipo: 'ritmo-acao', acao, id: data.id || null }
    if (all.length) { const c = all[0]; c.postMessage(msg); return c.focus() }
    const url = new URL('/', self.registration.scope)
    url.searchParams.set('acao', acao); if (data.id) url.searchParams.set('id', data.id)
    return self.clients.openWindow(url.href)
  })())
})
