import { useLeadsRepository } from '~/modules/leads/repositories'
import type { GiftEsimState, IGiftEsim } from '~/modules/leads/contracts/leads'

const STATES: GiftEsimState[] = ['open', 'issued', 'all']

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useGiftEsims = () => {
  const { t, locale } = useI18n()
  const { giftEsims } = useLeadsRepository()
  const { page, perPage, pageQuery, setPage, setPerPage, toFirst } = usePageQuery()

  const state = ref<GiftEsimState>('open')

  watch(state, toFirst)

  const { data, status } = useAsyncData(
    'cms:esim-gifts',
    () => giftEsims(state.value, pageQuery.value),
    { default: () => null, watch: [state, pageQuery] },
  )

  const rows = computed<IGiftEsim[]>(() => data.value?.items ?? [])
  const pages = computed(() => data.value?.pages ?? 1)
  const total = computed(() => data.value?.total ?? 0)

  const stateOptions = computed(() => STATES.map(value => ({ value, label: t(`cms.esim.gifts.states.${value}`) })))

  const day = (value: string | null) => value
    ? new Intl.DateTimeFormat(locale.value, { day: '2-digit', month: 'short' }).format(new Date(`${value}T00:00:00`))
    : '—'

  const tone = (row: IGiftEsim) => {
    if (row.status === 'issued') return 'is-issued'
    if (row.status === 'cancelled' || row.status === 'rejected') return 'is-cancelled'

    return row.due ? 'is-issue_failed' : 'is-paid'
  }

  const statusLabel = (row: IGiftEsim) => {
    if (row.status === 'issued') return t('cms.orders.gift.status.issued')
    if (row.status === 'cancelled' || row.status === 'rejected') return t('cms.orders.items.status.cancelled')

    return row.due ? t('cms.esim.gifts.due') : t('cms.orders.gift.status.open')
  }

  return {
    rows, status, state, stateOptions, day, tone, statusLabel,
    page, pages, total, perPage, setPage, setPerPage,
  }
}
