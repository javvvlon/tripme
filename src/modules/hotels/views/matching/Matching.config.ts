import { formatNumber } from '~/shared/utils/format'
import type { IMatchReason, MatchState } from '../../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const STATE_TABS: MatchState[] = ['pending', 'auto', 'confirmed', 'not_hotel']

export const SEARCH_DEBOUNCE_MS = 300

export const LOOKUP_MIN_CHARS = 3

export const percentOf = (score: number | null | undefined): number => Math.round(Math.max(0, Math.min(1, score ?? 0)) * 100)

export const sumsOf = (amount: number | null): string => (amount === null ? '' : formatNumber(amount, 'ru', { maximumFractionDigits: 0 }))

export const mapLink = (lat: number, lng: number): string => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

export const distanceOf = (reason: IMatchReason): { key: 'km' | 'meters', n: string } | null => {
  if (reason.meters === undefined) return null

  return reason.meters >= 1000
    ? { key: 'km', n: (reason.meters / 1000).toFixed(1) }
    : { key: 'meters', n: String(Math.round(reason.meters)) }
}
