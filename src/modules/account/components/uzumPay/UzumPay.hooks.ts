import { useAccountRepository } from '~/modules/account/repositories'
import type { IUzumOffer, UzumPayKind } from '~/modules/account/contracts/account'
import type { IUzumPayProps } from './UzumPay.d'

const POLL_MS = 3000

const MAX_POLLS = 40

const FAILED_STATES = ['declined', 'failed', 'reversed']

type UzumResult = 'checking' | 'paid' | 'failed' | 'pending'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useUzumPay = (props: IUzumPayProps, paid: (amountUzs: number) => void) => {
  const { t, locale } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const { failed } = useToast()
  const { uzumOffer, uzumStart, uzumCheck } = useAccountRepository()

  const offer = ref<IUzumOffer | null>(null)
  const choice = ref<UzumPayKind>('deposit')
  const starting = ref(false)
  const result = ref<UzumResult | null>(null)
  const resultAmount = ref(0)

  let timer: ReturnType<typeof setTimeout> | null = null

  const sum = (value: number) => `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(value).replace(/[\s,]/g, ' ')} ${t('cms.finance.sum')}`

  const dueLabel = computed(() => (props.due
    ? new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${props.due.date}T00:00:00`))
    : ''))

  const options = computed(() => {
    const amounts = offer.value?.offer

    if (!amounts) return []

    return [
      ...(amounts.deposit_due_uzs > 0 && amounts.deposit_due_uzs < amounts.balance_uzs
        ? [{ key: 'deposit' as const, label: t('account.order.uzum.deposit'), hint: props.due && !props.due.overdue ? t('account.order.uzum.depositHintDue', { date: dueLabel.value }) : t('account.order.uzum.depositHint'), value: amounts.deposit_due_uzs }]
        : []),
      { key: 'balance' as const, label: t('account.order.uzum.balance'), hint: '', value: amounts.balance_uzs },
    ]
  })

  const chosen = computed(() => options.value.find(option => option.key === choice.value) ?? options.value.at(-1) ?? null)

  const visible = computed(() => Boolean(offer.value?.available && options.value.length) || result.value !== null)

  watch(options, (list) => {
    const first = list[0]

    if (first && !list.some(option => option.key === choice.value)) choice.value = first.key
  }, { immediate: true })

  async function load() {
    try {
      offer.value = await uzumOffer(props.orderId)
    }
    catch {
      offer.value = null
    }
  }

  async function pay() {
    if (!chosen.value || starting.value) return

    starting.value = true

    try {
      const started = await uzumStart(props.orderId, chosen.value.key, locale.value)

      window.location.assign(started.url)
    }
    catch (e) {
      failed(e)
      starting.value = false
    }
  }

  async function poll(number: string, attempt: number, once: boolean) {
    const check = await uzumCheck(props.orderId, number).catch(() => null)

    if (check) resultAmount.value = check.amount_uzs

    if (check?.paid) {
      result.value = 'paid'
      paid(check.amount_uzs)
      await load()

      return
    }

    if (once || (check && FAILED_STATES.includes(check.state))) {
      result.value = 'failed'

      return
    }

    if (attempt >= MAX_POLLS) {
      result.value = 'pending'

      return
    }

    timer = setTimeout(() => poll(number, attempt + 1, false), POLL_MS)
  }

  onMounted(async () => {
    await load()

    const number = typeof route.query.uzum === 'string' ? route.query.uzum : ''

    if (!number) return

    const failedReturn = route.query.result === 'fail'
    const query = { ...route.query }

    delete query.uzum
    delete query.result
    await router.replace({ query })

    result.value = 'checking'
    await poll(number, 0, failedReturn)
  })

  watch(() => props.version, load)

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer)
  })

  return { offer, options, choice, chosen, starting, result, resultAmount, visible, dueLabel, sum, pay }
}
