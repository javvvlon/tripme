import { COMPLETENESS_CHECKS, MIN_PHOTOS, PUBLISH_CHECKS } from '../../contracts/hotels'
import type { CompletenessCheck, HotelSection, IHotelDraft } from '../../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const SECTION_ICONS: Record<HotelSection, string> = {
  main: 'pin',
  photos: 'image',
  amenities: 'wave',
  texts: 'doc',
  operators: 'layers',
  history: 'clock',
}

export const CHECK_SECTION: Record<CompletenessCheck, HotelSection> = {
  basics: 'main',
  place: 'main',
  pin: 'main',
  photo: 'photos',
  photos: 'photos',
  short: 'texts',
  about: 'texts',
  amenities: 'amenities',
  beach: 'amenities',
  translations: 'texts',
}

export function checksOf(draft: IHotelDraft): Record<CompletenessCheck, boolean> {
  return {
    basics: Boolean(draft.name.trim() && (draft.stars !== null || draft.kind !== 'hotel')),
    place: Boolean(draft.country && draft.resort.trim()),
    pin: draft.lat !== null && draft.lng !== null,
    photo: draft.photos.length > 0,
    photos: draft.photos.length >= MIN_PHOTOS,
    short: Boolean(draft.texts.ru.short.trim()),
    about: Boolean(draft.texts.ru.about.trim()),
    amenities: Object.keys(draft.amenities).length >= 5,
    beach: Boolean(draft.beachLine),
    translations: Boolean(draft.texts.uz.short.trim() && draft.texts.en.short.trim()),
  }
}

export const missingOf = (draft: IHotelDraft): CompletenessCheck[] => {
  const checks = checksOf(draft)

  return COMPLETENESS_CHECKS.filter(key => !checks[key])
}

export const problemsOf = (draft: IHotelDraft): CompletenessCheck[] => {
  const checks = checksOf(draft)

  return PUBLISH_CHECKS.filter(key => !checks[key])
}

export function parsePoint(value: string): { lat: number, lng: number } | null {
  const text = value.trim()
  const fromUrl = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(text) ?? /[?&](?:q|ll|query)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/.exec(text)
  const plain = /^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/.exec(text)
  const match = fromUrl ?? plain

  if (!match) return null

  const lat = Number(match[1])
  const lng = Number(match[2])

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null

  return { lat, lng }
}

export const mapLink = (lat: number, lng: number): string => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
