import { useReferencesRepository } from '~/search_engine/repositories/references.repository'
import type { IUzsRates } from '~/search_engine/contracts/references'
import { formatNumber } from '~/shared/utils/format'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IMoneyLike {
  amount: number
  currency: string
}

const ROUND_TO = 1000

export const useUzsRates = () => {
  const { fetchRates } = useReferencesRepository()
  const { t, locale } = useI18n()

  const ratesData = useAsyncData<IUzsRates | null>(
    'uzs-rates',
    () => fetchRates().catch(() => null),
    { default: () => null },
  )

  const rates = ratesData.data

  const toUzs = (money: IMoneyLike): number | null => {
    if (money.currency === 'UZS') return money.amount

    const rate = rates.value?.rates?.[money.currency]

    return rate ? Math.round((money.amount * rate) / ROUND_TO) * ROUND_TO : null
  }

  const amount = (value: number) => formatNumber(value, locale.value, { maximumFractionDigits: 0 })

  const approxUzs = (money: IMoneyLike): string => {
    if (money.currency === 'UZS') return ''

    const value = toUzs(money)

    return value === null ? '' : t('price.uzsApprox', { amount: amount(value) })
  }

  const usdRate = computed(() => {
    const rate = rates.value?.rates?.USD

    return rate ? amount(Math.round(rate)) : ''
  })

  const uzsLabel = (value: number): string => t('price.uzsApprox', { amount: amount(value) })

  return { rates, ready: ratesData, toUzs, approxUzs, uzsLabel, usdRate }
}
