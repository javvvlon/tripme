import { useAccountRepository } from '~/modules/account/repositories'

const WATCH_EVERY_MS = 15_000

const WATCH_FOR_MS = 20 * 60_000

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useCustomerOrder = () => {
  const { t } = useI18n()
  const { loadFailed, failed, saved } = useToast()
  const { ask } = useConfirm()
  const route = useRoute()
  const { order: fetchOrder, uploadDocument, removeDocument } = useAccountRepository()

  const id = computed(() => String(route.params.id ?? ''))

  const { data: order, status, error, refresh } = useAsyncData(
    () => `account:order:${id.value}`,
    () => fetchOrder(id.value),
  )

  const missing = computed(() => {
    const failure = error.value as { status?: number, statusCode?: number } | null

    return failure?.status === 404 || failure?.statusCode === 404
  })

  watch(error, (failure) => {
    if (failure && !missing.value) loadFailed(t('account.order.loadFailed'))
  })

  const history = computed(() => [...(order.value?.history ?? [])].reverse())

  const uploading = ref(false)

  async function upload(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]

    input.value = ''

    if (!file) return

    uploading.value = true

    try {
      await uploadDocument(id.value, file)
      saved(t('account.order.uploaded'))
      await refresh()
    }
    catch (e) {
      failed(e)
    }
    finally {
      uploading.value = false
    }
  }

  async function removeOwn(documentId: string, name: string) {
    if (!await ask({ title: t('account.order.removeFileTitle'), subject: name, confirmLabel: t('account.order.removeFile'), tone: 'danger' })) return

    try {
      await removeDocument(documentId)
      await refresh()
    }
    catch (e) {
      failed(e)
    }
  }

  let watcher: ReturnType<typeof setInterval> | null = null
  let watchUntil = 0

  const stopWatching = () => {
    if (watcher) clearInterval(watcher)
    watcher = null
  }

  function watchPayments() {
    watchUntil = Date.now() + WATCH_FOR_MS

    if (watcher) return

    watcher = setInterval(() => {
      if (Date.now() > watchUntil) return stopWatching()
      if (!document.hidden) void refresh()
    }, WATCH_EVERY_MS)
  }

  function paymentArrived(amount: number) {
    stopWatching()
    saved(t('account.order.paynet.arrivedToast', { amount: new Intl.NumberFormat().format(Math.round(amount)) }))
  }

  onBeforeUnmount(stopWatching)

  return { order, status, missing, history, uploading, upload, removeOwn, watchPayments, paymentArrived }
}
