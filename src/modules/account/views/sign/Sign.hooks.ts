import { useAccountRepository } from '~/modules/account/repositories'
import { SigningError } from '~/modules/account/models/SigningError'
import type { ISigningErrorRaw } from '~/modules/account/models/SigningError'
import type { IClientSigning, ISigningSnapshot, SnapshotChange } from '~/modules/account/contracts/signing'

/**
 * @author Javlon Khalimjonov
 */
export type SignPhase = 'review' | 'code'

export interface ISignChangeRow {
  key: SnapshotChange
  before: string
  after: string
}

export const useSigning = () => {
  const route = useRoute()
  const { t, locale } = useI18n()
  const { failed } = useToast()
  const { signing: fetchSigning, requestSignCode, sign, documentUrl } = useAccountRepository()
  const { open: openDocument, opening } = useDocumentOpener(documentUrl)

  const orderId = computed(() => String(route.params.id ?? ''))
  const view = ref<IClientSigning | null>(null)
  const loading = ref(true)
  const missing = ref(false)
  const ticks = reactive({ privacy: false, offer: false })
  const phase = ref<SignPhase>('review')
  const code = ref('')
  const busy = ref(false)
  const error = ref('')
  const attemptsLeft = ref<number | null>(null)
  const exhausted = ref(false)
  const resendAt = ref(0)
  const lockedUntil = ref(0)
  const now = ref(Date.now())
  let timer: ReturnType<typeof setInterval> | null = null

  const snapshot = computed<ISigningSnapshot | null>(() => view.value?.signature?.snapshot ?? null)
  const legalReady = computed(() => Boolean(view.value?.legal.offer && view.value?.legal.privacy))
  const ready = computed(() => ticks.privacy && ticks.offer && legalReady.value)
  const resendIn = computed(() => Math.max(0, Math.ceil((resendAt.value - now.value) / 1000)))
  const lockIn = computed(() => Math.max(0, Math.ceil((lockedUntil.value - now.value) / 1000)))
  const balance = computed(() => {
    const total = view.value?.signature?.total_uzs ?? null
    const deposit = view.value?.signature?.deposit_uzs ?? null

    return total !== null && deposit !== null ? Math.max(0, total - deposit) : null
  })

  const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  const days = (from: string | null, to: string | null): string => (from ? formatDayRange(from, to ?? '', locale.value) : '')

  const changes = computed<ISignChangeRow[]>(() => {
    const signature = view.value?.signature
    const before = signature?.previous
    const after = signature?.snapshot

    if (!signature || !before || !after || view.value?.state !== 'sent') return []

    return signature.changes.map((key) => {
      if (key === 'dates') return { key, before: days(before.trip.check_in, before.trip.return_date), after: days(after.trip.check_in, after.trip.return_date) }
      if (key === 'hotel') return { key, before: before.trip.hotel, after: after.trip.hotel }
      if (key === 'deposit') return { key, before: `${before.deposit_percent ?? 0}%`, after: `${after.deposit_percent ?? 0}%` }
      if (key === 'balance_due') return { key, before: shortDate(before.balance_due), after: shortDate(after.balance_due) }
      if (key === 'travellers') return { key, before: String(before.travellers.length), after: String(after.travellers.length) }

      return { key, before: '', after: '' }
    })
  })

  function shortDate(value: string | null): string {
    return value ? formatDate(value, locale.value, { day: 'numeric', month: 'long' }) : '—'
  }

  function resetEntry() {
    phase.value = 'review'
    code.value = ''
    error.value = ''
    attemptsLeft.value = null
    exhausted.value = false
  }

  async function load() {
    loading.value = !view.value

    try {
      view.value = await fetchSigning(orderId.value, locale.value)
      missing.value = false
    }
    catch {
      missing.value = !view.value
    }
    finally {
      loading.value = false
    }
  }

  async function handle(raw: unknown) {
    const failure = SigningError.fromRaw(raw as ISigningErrorRaw)
    const retry = failure.get('retryAfter')

    if (failure.is('order_changed', 'legal_changed', 'not_pending')) {
      resetEntry()
      ticks.privacy = false
      ticks.offer = false
      await load()

      return
    }

    if (failure.is('invalid_code')) {
      attemptsLeft.value = failure.get('attemptsLeft')
      code.value = ''

      if (attemptsLeft.value === 0) {
        exhausted.value = true

        return
      }

      error.value = t('account.sign.errors.invalid', { n: attemptsLeft.value ?? 0 })

      return
    }

    if (failure.is('too_many_attempts')) {
      exhausted.value = true
      code.value = ''

      return
    }

    if (failure.is('too_many_requests')) {
      if (retry) lockedUntil.value = Date.now() + retry * 1000

      error.value = retry ? '' : t('account.sign.errors.tooMany')

      return
    }

    if (failure.is('code_expired')) {
      code.value = ''
      error.value = t('account.sign.errors.expired')

      return
    }

    if (failure.is('sms_unavailable', 'no_phone', 'legal_missing', 'consents_required')) {
      error.value = t(`account.sign.errors.${failure.get('failure')}`)

      return
    }

    failed(raw)
  }

  async function getCode() {
    const signature = view.value?.signature

    if (!signature || !ready.value || busy.value || lockIn.value > 0) return

    busy.value = true
    error.value = ''

    try {
      const sent = await requestSignCode(orderId.value, signature.id, locale.value)

      phase.value = 'code'
      code.value = ''
      exhausted.value = false
      attemptsLeft.value = null
      resendAt.value = Date.now() + sent.resend_in * 1000
    }
    catch (e) {
      await handle(e)
    }
    finally {
      busy.value = false
    }
  }

  async function submit() {
    const signature = view.value?.signature
    const legal = view.value?.legal

    if (!signature || !legal?.offer || !legal.privacy || code.value.length !== 6 || busy.value) return

    busy.value = true
    error.value = ''

    try {
      view.value = await sign(orderId.value, {
        signatureId: signature.id,
        code: code.value,
        privacy: ticks.privacy,
        offer: ticks.offer,
        offerVersionId: legal.offer.id,
        privacyVersionId: legal.privacy.id,
      }, locale.value)
      resetEntry()
    }
    catch (e) {
      await handle(e)
    }
    finally {
      busy.value = false
    }
  }

  onMounted(() => {
    void load()
    timer = setInterval(() => { now.value = Date.now() }, 1000)
  })

  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
  })

  return {
    orderId, view, loading, missing, snapshot, ticks, phase, code, busy, error, attemptsLeft, exhausted,
    resendIn, lockIn, ready, legalReady, balance, changes, opening,
    clock, days, shortDate, load, getCode, submit, openDocument, resetEntry,
  }
}
