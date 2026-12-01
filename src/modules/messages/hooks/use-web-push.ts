import { useMessagesRepository } from '~/modules/messages/repositories'
import type { WebPushState } from '~/modules/messages/contracts/messages'

const WORKER_URL = '/push-sw.js'
const OWNER_KEY = 'tm_push_owner'
const DISMISSED_KEY = 'tm_push_dismissed'

let bridged = false

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  }
  catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  }
  catch {}
}

const keyBytes = (key: string): Uint8Array<ArrayBuffer> => {
  const base64 = (key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))

  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i)

  return bytes
}

const sameKey = (subscription: PushSubscription, key: string): boolean => {
  const current = subscription.options.applicationServerKey

  if (!current) return true

  const expected = keyBytes(key)
  const actual = new Uint8Array(current)

  return actual.length === expected.length && actual.every((byte, index) => byte === expected[index])
}

const supported = (): boolean =>
  import.meta.client
  && window.isSecureContext
  && 'serviceWorker' in navigator
  && 'PushManager' in window
  && 'Notification' in window

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useWebPush = () => {
  const { webPushKey, subscribeWebPush, unsubscribeWebPush } = useMessagesRepository()
  const nuxt = useNuxtApp()

  const state = useState<WebPushState>('push:state', () => 'unsupported')
  const serverKey = useState<string | null>('push:key', () => null)
  const owner = useState<string>('push:user', () => '')
  const dismissed = useState<boolean>('push:dismissed', () => false)

  const current = async (): Promise<PushSubscription | null> => {
    const registration = await navigator.serviceWorker.getRegistration('/')

    return registration ? await registration.pushManager.getSubscription() : null
  }

  const save = async (subscription: PushSubscription) => {
    const json = subscription.toJSON()

    await subscribeWebPush({
      endpoint: subscription.endpoint,
      keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
      locale: String((nuxt.$i18n as { locale: { value: string } }).locale.value),
    })
    write(OWNER_KEY, owner.value)
  }

  const drop = async (subscription: PushSubscription | null) => {
    if (!subscription) return

    await unsubscribeWebPush(subscription.endpoint).catch(() => undefined)
    await subscription.unsubscribe().catch(() => false)
    write(OWNER_KEY, null)
  }

  const bridge = () => {
    if (bridged) return

    bridged = true
    navigator.serviceWorker.addEventListener('message', (event: MessageEvent<{ type?: string, url?: string }>) => {
      if (event.data?.type === 'tm-open' && event.data.url?.startsWith('/')) void navigateTo(event.data.url)
    })
  }

  async function start(userId: string) {
    if (!supported() || !userId) {
      state.value = 'unsupported'

      return
    }

    owner.value = userId
    dismissed.value = read(DISMISSED_KEY) === userId
    bridge()

    try {
      serverKey.value = await webPushKey()
    }
    catch {
      serverKey.value = null
    }

    if (!serverKey.value) {
      state.value = 'off'

      return
    }

    if (Notification.permission === 'denied') {
      state.value = 'blocked'

      return
    }

    const subscription = await current().catch(() => null)

    if (subscription && (read(OWNER_KEY) !== userId || !sameKey(subscription, serverKey.value) || Notification.permission !== 'granted')) {
      await drop(subscription)
      state.value = 'prompt'

      return
    }

    if (!subscription) {
      state.value = 'prompt'

      return
    }

    await save(subscription).catch(() => undefined)
    state.value = 'on'
  }

  async function enable(): Promise<boolean> {
    if (!supported() || !serverKey.value || !owner.value) return false

    const permission = await Notification.requestPermission()

    if (permission !== 'granted') {
      state.value = permission === 'denied' ? 'blocked' : 'prompt'

      return false
    }

    const registration = await navigator.serviceWorker.register(WORKER_URL, { scope: '/' })

    await navigator.serviceWorker.ready

    const existing = await registration.pushManager.getSubscription()

    if (existing && !sameKey(existing, serverKey.value)) await existing.unsubscribe()

    const subscription = (existing && sameKey(existing, serverKey.value) ? existing : null)
      ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(serverKey.value) })

    await save(subscription)
    state.value = 'on'

    return true
  }

  async function disable() {
    if (!supported()) return

    await drop(await current().catch(() => null))
    state.value = 'prompt'
  }

  async function release() {
    if (!supported()) return

    await drop(await current().catch(() => null))
    state.value = 'prompt'
  }

  function dismiss() {
    dismissed.value = true
    write(DISMISSED_KEY, owner.value)
  }

  return { state, dismissed, start, enable, disable, release, dismiss }
}
