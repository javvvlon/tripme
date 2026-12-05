import type { IHotelChange, IHotelPhoto } from '../../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const TEXT_FIELDS = ['name', 'resort', 'address', 'airport', 'checkIn', 'checkOut'] as const

export const NUMBER_FIELDS = ['airportKm', 'transferMin', 'openedYear', 'renovatedYear', 'beachM', 'territoryHa'] as const

export const FIELD_ORDER = [
  'name', 'altNames', 'kind', 'stars', 'country', 'resort', 'address', 'point', 'airport', 'airportKm', 'transferMin',
  'checkIn', 'checkOut', 'openedYear', 'renovatedYear', 'suitsFor', 'photos', 'amenities', 'topAmenities',
  'beachLine', 'beachType', 'beachM', 'territoryHa', 'texts',
]

const OWN_LABELS = new Set(['amenities', 'topAmenities', 'photos', 'texts', 'point'])

export const fieldLabelKey = (field: string): string => {
  const key = field === 'lat' || field === 'lng' ? 'point' : field

  return OWN_LABELS.has(key) ? `cms.hotels.history.fields.${key}` : `cms.hotels.fields.${key}`
}

const CLIP = 80

export const clip = (value: string): string => (value.length > CLIP ? `${value.slice(0, CLIP - 1)}…` : value)

export const listOf = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : [])

export const keysOf = (value: unknown): string[] => (value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value) : [])

export function listDiff(change: IHotelChange): { added: string[], removed: string[] } {
  const before = listOf(change.from)
  const after = listOf(change.to)

  return { added: after.filter(item => !before.includes(item)), removed: before.filter(item => !after.includes(item)) }
}

export function amenityDiff(change: IHotelChange): { added: string[], removed: string[], changed: string[] } {
  const before = (change.from ?? {}) as Record<string, unknown>
  const after = (change.to ?? {}) as Record<string, unknown>

  return {
    added: keysOf(after).filter(key => !(key in before)),
    removed: keysOf(before).filter(key => !(key in after)),
    changed: keysOf(after).filter(key => key in before && JSON.stringify(before[key]) !== JSON.stringify(after[key])),
  }
}

export function photoCounts(change: IHotelChange): { from: number, to: number, added: number, removed: number } {
  const before = (Array.isArray(change.from) ? change.from : []) as IHotelPhoto[]
  const after = (Array.isArray(change.to) ? change.to : []) as IHotelPhoto[]
  const urlsBefore = new Set(before.map(photo => photo.url))
  const urlsAfter = new Set(after.map(photo => photo.url))

  return {
    from: before.length,
    to: after.length,
    added: after.filter(photo => !urlsBefore.has(photo.url)).length,
    removed: before.filter(photo => !urlsAfter.has(photo.url)).length,
  }
}

type TextParts = Record<string, { short?: string, about?: string } | undefined>

export function textParts(change: IHotelChange): Array<{ locale: string, part: 'short' | 'about' }> {
  const before = (change.from ?? {}) as TextParts
  const after = (change.to ?? {}) as TextParts
  const locales = [...new Set([...keysOf(before), ...keysOf(after)])]
  const parts: Array<{ locale: string, part: 'short' | 'about' }> = []

  for (const locale of locales) {
    for (const part of ['short', 'about'] as const) {
      if ((before[locale]?.[part] ?? '') !== (after[locale]?.[part] ?? '')) parts.push({ locale, part })
    }
  }

  return parts
}
