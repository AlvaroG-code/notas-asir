/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'

declare const self: ServiceWorkerGlobalScope

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

// Llega un recordatorio desde la Edge Function
self.addEventListener('push', event => {
  const d = event.data?.json() ?? {}
  event.waitUntil(
    self.registration.showNotification(d.title ?? 'Mis notas ASIR', {
      body: d.body ?? '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: d.tag,
      data: { url: d.url ?? '/' },
    }).then(async () => {
      // Avisamos a las pestañas abiertas de que ha llegado (sirve para comprobar que funciona)
      for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
        c.postMessage({ tipo: 'push-mostrado', title: d.title, body: d.body, en: new Date().toISOString() })
      }
    }),
  )
})

// Al tocar la notificación abrimos (o enfocamos) la app
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = event.notification.data?.url ?? '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
      const w = ws[0]
      if (w) { w.navigate(url); return w.focus() }
      return self.clients.openWindow(url)
    }),
  )
})
