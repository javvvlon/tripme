import { useFinanceRepository } from '~/modules/finance/repositories'
import { CUSTOMER_DIRECTIONS, MIN_DEPOSIT_PERCENT, PAYMENT_CURRENCIES, PAYMENT_DIRECTIONS, PAYMENT_METHODS, UZUM_METHOD } from '~/modules/finance/contracts/finance'
import { today } from '~/shared/helpers/dates'
import type { FiscalKind, IFinanceRaw, IFiscalDraft, IPaymentDraft, IPaymentRaw } from '~/modules/finance/contracts/finance'
import type { IOrderFinanceProps } from './OrderFinance.d'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useOrderFinance = (props: IOrderFinanceProps, changed: (finance: IFinanceRaw) => Promise<void> | void) => {
  const { t, locale } = useI18n()
  const { failed, saved } = useToast()
  const { ask } = useConfirm()
  const { rates } = useUzsRates()
  const { overview, record, reverse, setFiscal, setDeposit, setBalanceDue, refundUzum, uzumRefundable, receiptUrl } = useFinanceRepository()
  const { open: openReceipt, opening: openingReceipt } = useDocumentOpener(receiptUrl)

  const finance = ref<IFinanceRaw | null>(null)
  const loading = ref(true)
  const busy = ref(false)
  const paying = ref(false)
  const editingDeposit = ref(false)
  const depositDraft = ref('')
  const editingDue = ref(false)
  const dueDraft = ref('')
  const refunding = ref<string | null>(null)
  const refundDraft = ref<number | null>(null)
  const refundLeft = ref<{ refunded: number, left: number } | null>(null)
  const fiscalOpen = ref(false)
  const fiscalFor = ref<IPaymentRaw | null>(null)
  const fiscalDraft = reactive<IFiscalDraft>({ kind: 'advance', url: '' })

  const blank = (): IPaymentDraft => ({
    direction: 'customer_in',
    amount: null,
    currency: 'UZS',
    fxRate: '',
    method: 'cash',
    paidAt: today(),
    note: '',
    receipt: null,
    fiscalUrl: '',
    fiscalKind: 'advance',
  })

  const draft = reactive<IPaymentDraft>(blank())

  const sum = (value: number): string =>
    `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(value)} ${t('cms.finance.sum')}`

  const plain = (value: number, digits = 2): string =>
    new Intl.NumberFormat(locale.value, { maximumFractionDigits: digits }).format(value)

  async function load() {
    loading.value = true

    try {
      finance.value = await overview(props.orderId)
    }
    catch (e) {
      failed(e)
    }
    finally {
      loading.value = false
    }
  }

  const adopt = async (next: IFinanceRaw) => {
    finance.value = next
    await changed(next)
  }

  watch(() => [props.orderId, props.version], load, { immediate: true })

  watch(() => draft.currency, (currency) => {
    const rate = currency === 'UZS' ? null : finance.value?.rates?.[currency] ?? rates.value?.rates?.[currency]

    draft.fxRate = rate ? String(Math.round(rate * 100) / 100) : ''
  })

  const directions = computed(() => PAYMENT_DIRECTIONS
    .filter(direction => finance.value?.can_reverse || CUSTOMER_DIRECTIONS.includes(direction))
    .map(value => ({ value, label: t(`cms.finance.directions.${value}`) })))

  const methods = computed(() => PAYMENT_METHODS.map(value => ({ value, label: t(`cms.finance.methods.${value}`) })))

  const currencies = PAYMENT_CURRENCIES.map(value => ({ value, label: value }))

  const needsReceipt = computed(() => CUSTOMER_DIRECTIONS.includes(draft.direction))

  const draftUzs = computed(() => {
    const amount = draft.amount ?? Number.NaN
    const rate = draft.currency === 'UZS' ? 1 : Number(draft.fxRate.replace(/\s/g, '').replace(',', '.'))

    return Number.isFinite(amount) && amount > 0 && Number.isFinite(rate) && rate > 0 ? Math.round(amount * rate) : null
  })

  watch(() => [draft.direction, draftUzs.value, draft.fiscalUrl.trim() !== ''] as const, ([direction, uzs]) => {
    const balance = finance.value?.balance_uzs ?? 0

    draft.fiscalKind = direction === 'customer_refund' ? 'refund' : uzs !== null && balance > 0 && uzs >= balance ? 'sale' : 'advance'
  })

  const canSave = computed(() =>
    draftUzs.value !== null && (!needsReceipt.value || Boolean(draft.receipt)) && !busy.value)

  const depositProgress = computed(() => {
    const value = finance.value

    if (!value || !value.deposit_uzs) return 0

    return Math.min(100, Math.round(Math.max(0, value.received_uzs) / value.deposit_uzs * 100))
  })

  const kindsFor = (direction: string | undefined) => (direction === 'customer_refund' ? ['refund'] as FiscalKind[] : ['advance', 'sale'] as FiscalKind[])
    .map(value => ({ value, label: t(`cms.finance.fiscal.kinds.${value}`) }))

  const fiscalKinds = computed(() => kindsFor(fiscalFor.value?.direction))

  const draftFiscalKinds = computed(() => kindsFor(draft.direction))

  const fiscalReady = computed(() => /^https?:\/\/\S+$/i.test(fiscalDraft.url.trim()) && !busy.value)

  const rows = computed(() => (finance.value?.payments ?? []).map((payment: IPaymentRaw) => ({
    ...payment,
    fiscalLabel: payment.fiscal ? t('cms.finance.fiscal.open', { kind: t(`cms.finance.fiscal.short.${payment.fiscal.kind}`) }) : '',
    canAddFiscal: Boolean(payment.fiscal_kind) && !payment.fiscal,
    canReplaceFiscal: Boolean(payment.fiscal) && Boolean(finance.value?.can_replace_fiscal),
    title: payment.reverses ? t('cms.finance.reversal') : t(`cms.finance.directions.${payment.direction}`),
    meta: [
      payment.paid_at.split('-').reverse().join('.'),
      t(`cms.finance.methods.${payment.method}`),
      payment.recorded_by ? t('cms.finance.byWhom', { name: payment.recorded_by }) : '',
    ].filter(Boolean).join(' · '),
    main: payment.currency === 'UZS' ? sum(payment.amount_uzs) : `${plain(payment.amount)} ${payment.currency}`,
    sub: payment.currency === 'UZS' ? '' : t('cms.finance.paymentUzs', { amount: sum(payment.amount_uzs), rate: plain(payment.fx_rate) }),
    outgoing: payment.direction === 'supplier_out' || payment.direction === 'customer_refund',
    canReverse: Boolean(finance.value?.can_reverse) && !payment.system && !payment.reverses && !payment.reversed,
    canRefund: Boolean(finance.value?.can_reverse) && payment.method === UZUM_METHOD && payment.direction === 'customer_in' && !payment.reverses && !payment.reversed && (payment.refundable_uzs ?? 0) > 0,
    refundTag: !payment.refunded_uzs
      ? ''
      : (payment.refundable_uzs ?? 0) <= 0
          ? t('cms.finance.uzumRefundedFull')
          : t('cms.finance.uzumRefundedPart', { done: sum(payment.refunded_uzs), total: sum(payment.amount_uzs) }),
  })))

  async function openRefund(payment: IPaymentRaw) {
    refunding.value = payment.uuid
    refundDraft.value = null
    refundLeft.value = null

    try {
      const state = await uzumRefundable(payment.uuid)

      refundLeft.value = { refunded: state.refunded_uzs, left: state.refundable_uzs }
      refundDraft.value = state.refundable_uzs || null
    }
    catch (e) {
      failed(e)
      closeRefund()
    }
  }

  function closeRefund() {
    refunding.value = null
    refundDraft.value = null
    refundLeft.value = null
  }

  async function submitRefund(payment: IPaymentRaw) {
    const amount = refundDraft.value ?? 0

    if (!(amount > 0)) return

    if (!await ask({
      title: t('cms.finance.uzumRefundTitle'),
      description: t('cms.finance.uzumRefundText', { amount: sum(amount) }),
      confirmLabel: t('cms.finance.uzumRefundConfirm'),
      tone: 'danger',
    })) return

    busy.value = true

    try {
      await refundUzum(payment.uuid, Math.round(amount))
      await adopt(await overview(props.orderId))
      closeRefund()
      saved(t('cms.finance.uzumRefundDone'))
    }
    catch (e) {
      failed(e)
    }
    finally {
      busy.value = false
    }
  }

  function openFiscal(payment: IPaymentRaw) {
    fiscalFor.value = payment
    fiscalDraft.kind = payment.fiscal?.kind ?? payment.fiscal_kind ?? (payment.direction === 'customer_refund' ? 'refund' : 'advance')
    fiscalDraft.url = payment.fiscal?.url ?? ''
    fiscalOpen.value = true
  }

  async function saveFiscal() {
    const payment = fiscalFor.value

    if (!payment || !fiscalReady.value) return

    busy.value = true

    try {
      await adopt(await setFiscal(payment.uuid, fiscalDraft))
      fiscalOpen.value = false
      saved(t('cms.finance.fiscal.saved'))
    }
    catch (e) {
      failed(e)
    }
    finally {
      busy.value = false
    }
  }

  function openForm() {
    Object.assign(draft, blank())
    paying.value = true
  }

  function pickReceipt(event: Event) {
    draft.receipt = (event.target as HTMLInputElement).files?.[0] ?? null
  }

  async function submit() {
    if (!canSave.value) return

    busy.value = true

    try {
      await adopt(await record(props.orderId, draft))
      paying.value = false
      saved(t('cms.finance.saved'))
    }
    catch (e) {
      failed(e)
    }
    finally {
      busy.value = false
    }
  }

  async function undo(payment: IPaymentRaw) {
    if (!await ask({
      title: t('cms.finance.reverseTitle'),
      description: t('cms.finance.reverseText', { amount: sum(payment.amount_uzs) }),
      confirmLabel: t('cms.finance.reverseConfirm'),
      tone: 'danger',
    })) return

    busy.value = true

    try {
      await adopt(await reverse(payment.uuid))
      saved(t('cms.finance.reverseDone'))
    }
    catch (e) {
      failed(e)
    }
    finally {
      busy.value = false
    }
  }

  function editDeposit() {
    depositDraft.value = String(finance.value?.deposit_percent ?? '')
    editingDeposit.value = true
  }

  async function saveDeposit() {
    const value = Number(depositDraft.value)

    if (!Number.isInteger(value) || value < MIN_DEPOSIT_PERCENT || value > 100) {
      failed(null, t('cms.errors.guards.depositPercent'))

      return
    }

    busy.value = true

    try {
      await adopt(await setDeposit(props.orderId, value))
      editingDeposit.value = false
    }
    catch (e) {
      failed(e)
    }
    finally {
      busy.value = false
    }
  }

  const dueLabel = computed(() => {
    const due = finance.value?.balance_due

    return due ? new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${due.date}T00:00:00`)) : ''
  })

  function editDue() {
    dueDraft.value = finance.value?.balance_due?.date ?? ''
    editingDue.value = true
  }

  async function saveDue(useDefault = false) {
    if (!useDefault && !dueDraft.value) return

    busy.value = true

    try {
      await adopt(await setBalanceDue(props.orderId, useDefault ? null : dueDraft.value))
      editingDue.value = false
    }
    catch (e) {
      failed(e)
    }
    finally {
      busy.value = false
    }
  }

  return {
    editingDue, dueDraft, dueLabel, editDue, saveDue,
    finance, loading, busy, paying, draft, rows, directions, methods, currencies,
    refunding, refundDraft, refundLeft, openRefund, closeRefund, submitRefund,
    fiscalOpen, fiscalFor, fiscalDraft, fiscalKinds, draftFiscalKinds, fiscalReady, openFiscal, saveFiscal,
    needsReceipt, draftUzs, canSave, depositProgress, editingDeposit, depositDraft,
    sum, openForm, pickReceipt, openReceipt, openingReceipt, submit, undo, editDeposit, saveDeposit, reload: load,
  }
}
