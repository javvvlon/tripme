const LOCALE = /^\/(ru|uz|en)(?=\/|$)/
const APP_AREAS = ['/account', '/app']

const viewOf = (href) => {
  const url = new URL(href, self.location.origin)

  return { path: url.pathname.replace(LOCALE, '') || '/', client: url.searchParams.get('client') || '' }
}

const sameView = (a, b) => a.path === b.path && a.client === b.client

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}

  try {
    data = event.data ? event.data.json() : {}
  }
  catch {
    data = { body: event.data ? event.data.text() : '' }
  }

  const url = new URL(data.url || '/', self.location.origin).href
  const target = viewOf(url)

  event.waitUntil((async () => {
    const open = await windows()

    if (open.some(client => client.focused && sameView(viewOf(client.url), target))) return

    await self.registration.showNotification(data.title || 'TripMe', {
      body: data.body || '',
      tag: data.tag || 'tm',
      renotify: true,
      icon: '/apple-touch-icon.png',
      data: { url },
    })
  })())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const url = (event.notification.data && event.notification.data.url) || '/'
  const target = viewOf(url)

  event.waitUntil((async () => {
    const open = (await windows()).filter(client => new URL(client.url).origin === self.location.origin)
    const exact = open.find(client => sameView(viewOf(client.url), target))

    if (exact) {
      await exact.focus()

      return
    }

    const inApp = open.find(client => APP_AREAS.some(area => viewOf(client.url).path.startsWith(area)))

    if (inApp) {
      inApp.postMessage({ type: 'tm-open', url })
      await inApp.focus()

      return
    }

    await self.clients.openWindow(url)
  })())
})
