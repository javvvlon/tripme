import type { Money } from '~/search_engine/contracts/search'
import { dateFormatter } from '~/shared/helpers/format-date'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const GROUP_SPACE = '\u00A0'

export function formatNumber(value: number, locale = 'ru', options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(locale, options)
    .formatToParts(value)
    .map(part => (part.type === 'group' ? GROUP_SPACE : part.value))
    .join('')
}

export function formatMoney(money: Money, locale = 'ru'): string {
  return formatNumber(money.amount, locale, {
    style: 'currency',
    currency: money.currency,
    maximumFractionDigits: 0,
  })
}

export function formatCompactAmount(amount: number, locale = 'ru'): string {
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDateRange(startISO: string, nights: number, locale = 'ru'): string {
  const start = new Date(startISO)
  if (Number.isNaN(start.getTime())) return ''

  const end = new Date(start)
  end.setDate(end.getDate() + nights)

  const format = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' })
  return `${format.format(start)} — ${format.format(end)}`
}

export function formatDayRange(fromISO: string, toISO = '', locale = 'ru'): string {
  const from = new Date(`${fromISO}T00:00:00`)
  if (Number.isNaN(from.getTime())) return ''

  const format = dateFormatter(locale, { day: 'numeric', month: 'short' })
  const to = toISO && toISO > fromISO ? new Date(`${toISO}T00:00:00`) : null

  return to ? format.formatRange(from, to) : format.format(from)
}

export function formatDistance(metres: number, locale = 'ru'): string {
  return metres >= 1000
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(metres / 1000)} km`
    : `${metres} m`
}

export function formatCountdown(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds))
  const tail = `${String(total % 60).padStart(2, '0')}`

  if (total >= 3600) return `${Math.floor(total / 3600)}:${String(Math.floor(total / 60) % 60).padStart(2, '0')}:${tail}`

  return `${Math.floor(total / 60)}:${tail}`
}
