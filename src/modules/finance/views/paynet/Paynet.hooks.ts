import { useFinanceRepository } from '~/modules/finance/repositories/finance.repository'
import type { IPaynetReport } from '~/modules/finance/contracts/finance'

export const PAYNET_PERIODS = ['today', 'yesterday', 'week', 'month'] as const

export type PaynetPeriod = typeof PAYNET_PERIODS[number] | 'custom'

const DAY_MS = 86_400_000

const TASHKENT_OFFSET_MS = 5 * 3_600_000

const dayOf = (ms: number): string => new Date(ms + TASHKENT_OFFSET_MS).toISOString().slice(0, 10)

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const usePaynet = () => {
  const { paynetReport } = useFinanceRepository()

  const today = dayOf(Date.now())

  const rangeOf = (period: PaynetPeriod): [string, string] => {
    const now = Date.now()

    switch (period) {
      case 'yesterday': return [dayOf(now - DAY_MS), dayOf(now - DAY_MS)]
      case 'week': return [dayOf(now - 6 * DAY_MS), today]
      case 'month': return [dayOf(now - 29 * DAY_MS), today]
      default: return [today, today]
    }
  }

  const period = ref<PaynetPeriod>('today')
  const from = ref(today)
  const to = ref(today)

  watch(period, (value) => {
    if (value === 'custom') return

    const [start, end] = rangeOf(value)

    from.value = start
    to.value = end
  })

  const pick = (field: 'from' | 'to', value: string) => {
    if (!value) return

    period.value = 'custom'

    if (field === 'from') from.value = value
    else to.value = value
  }

  const { data: report, status, refresh } = useAsyncData(
    'cms:paynet',
    () => paynetReport(from.value, to.value),
    { default: () => null as IPaynetReport | null, watch: [from, to] },
  )

  return { period, from, to, pick, report, status, refresh, today }
}
