import { Model } from '~/shared/helpers/model'
import { HOTEL_LOCALES } from '../contracts/hotels'
import type {
  CompletenessCheck, ICompleteness, IHotelBrief, IHotelBriefRaw, IHotelDraft, IHotelPage, IHotelPageRaw, IHotelRaw, IHotelRow, IHotelRowRaw,
  IHotelConflictRaw, IHotelEvent, IHotelEventRaw, IHotelPublicRaw, IHotelStats, IHotelStatsRaw, IHotelText, ILinkedSupplier, IStaffRef, HotelLocale, HotelStatus,
} from '../contracts/hotels'
import type { IHotelGalleryPhoto } from '~/shared/components/hotelGallery/HotelGallery.d'
import type { IHotelAboutView } from '~/shared/components/hotelAbout/HotelAbout.d'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IHotelCard {
  id: string
  draft: IHotelDraft
  countryLabel: string
  status: HotelStatus
  publishedAt: string | null
  archivedAt: string | null
  updatedAt: string
  updatedBy: IStaffRef | null
  completeness: ICompleteness
  problems: CompletenessCheck[]
  demand: number
  suppliers: ILinkedSupplier[]
}

const emptyTexts = (): Record<HotelLocale, IHotelText> =>
  Object.fromEntries(HOTEL_LOCALES.map(locale => [locale, { short: '', about: '' }])) as Record<HotelLocale, IHotelText>

export const briefOf = (raw: IHotelBriefRaw): IHotelBrief => ({
  id: raw.id,
  name: raw.name,
  stars: raw.stars,
  kind: raw.kind,
  resort: raw.resort,
  cover: raw.cover,
  photos: raw.photos,
})

export class HotelCard extends Model<IHotelCard> {
  protected static override mapRaw(raw: IHotelRaw): IHotelCard {
    const texts = emptyTexts()

    for (const locale of HOTEL_LOCALES) {
      texts[locale] = { short: raw.texts?.[locale]?.short ?? '', about: raw.texts?.[locale]?.about ?? '' }
    }

    return {
      id: raw.id,
      draft: {
        name: raw.name,
        altNames: [...raw.alt_names],
        kind: raw.kind,
        stars: raw.stars,
        country: raw.country,
        resort: raw.resort,
        address: raw.address,
        lat: raw.lat,
        lng: raw.lng,
        airport: raw.airport,
        airportKm: raw.airport_km,
        transferMin: raw.transfer_min,
        checkIn: raw.check_in,
        checkOut: raw.check_out,
        openedYear: raw.opened_year,
        renovatedYear: raw.renovated_year,
        suitsFor: [...raw.suits_for],
        amenities: { ...raw.amenities },
        topAmenities: [...raw.top_amenities],
        beachLine: raw.beach_line,
        beachType: raw.beach_type,
        beachM: raw.beach_m,
        territoryHa: raw.territory_ha,
        photos: raw.photos.map(photo => ({ url: photo.url, category: photo.category, caption: { ...photo.caption } })),
        texts,
      },
      countryLabel: raw.country_label,
      status: raw.status,
      publishedAt: raw.published_at,
      archivedAt: raw.archived_at,
      updatedAt: raw.updated_at,
      updatedBy: raw.updated_by,
      completeness: raw.completeness,
      problems: raw.problems,
      demand: raw.demand,
      suppliers: raw.suppliers.map(row => ({
        id: row.id,
        operator: row.operator,
        code: row.code,
        name: row.name,
        stars: row.stars,
        resort: row.resort,
        state: row.state,
        score: row.score,
        demand: row.demand,
        lastSeenAt: row.last_seen_at,
      })),
    }
  }
}

export class HotelRow extends Model<IHotelRow> {
  protected static override mapRaw(raw: IHotelRowRaw): IHotelRow {
    return {
      id: raw.id,
      name: raw.name,
      stars: raw.stars,
      kind: raw.kind,
      countryLabel: raw.country_label,
      resort: raw.resort,
      status: raw.status,
      archivedAt: raw.archived_at,
      cover: raw.cover,
      photos: raw.photos,
      completeness: raw.completeness,
      demand: raw.demand,
      operators: raw.operators,
      updatedBy: raw.updated_by,
      updatedAt: raw.updated_at,
    }
  }

  static page(raw: IHotelPageRaw): IHotelPage {
    return {
      items: raw.items.map(item => HotelRow.fromRaw<HotelRow, IHotelRowRaw, IHotelRow>(item).toObject()),
      total: raw.total,
      pages: raw.pages,
      countries: raw.countries,
    }
  }
}

export const statsOf = (raw: IHotelStatsRaw): IHotelStats => ({
  total: raw.total,
  published: raw.published,
  noPhotos: raw.no_photos,
  pending: raw.pending,
  auto: raw.auto,
  coverage: raw.coverage,
})

export interface IHotelPublicView {
  id: string
  name: string
  stars: number | null
  resort: string
  countryLabel: string
  photos: IHotelGalleryPhoto[]
  about: IHotelAboutView
}

const pickLocale = (locale: string): HotelLocale => ((HOTEL_LOCALES as readonly string[]).includes(locale) ? locale as HotelLocale : 'ru')

export const publicViewOf = (raw: IHotelPublicRaw, locale: string): IHotelPublicView => {
  const lang = pickLocale(locale)
  const text = (key: keyof IHotelText): string => raw.texts?.[lang]?.[key]?.trim() || raw.texts?.ru?.[key]?.trim() || ''

  return {
    id: raw.id,
    name: raw.name,
    stars: raw.stars,
    resort: raw.resort,
    countryLabel: raw.country_label,
    photos: (raw.photos ?? []).map(photo => ({ url: photo.url, caption: photo.caption?.[lang] || photo.caption?.ru || '' })),
    about: {
      short: text('short'),
      about: text('about'),
      amenities: raw.amenities ?? {},
      topAmenities: raw.top_amenities ?? [],
      suitsFor: raw.suits_for ?? [],
      beachLine: raw.beach_line ?? '',
      beachType: raw.beach_type ?? '',
      beachM: raw.beach_m,
      airport: raw.airport ?? '',
      airportKm: raw.airport_km,
      transferMin: raw.transfer_min,
      checkIn: raw.check_in ?? '',
      checkOut: raw.check_out ?? '',
      openedYear: raw.opened_year,
      renovatedYear: raw.renovated_year,
    },
  }
}

export const eventOf = (raw: IHotelEventRaw): IHotelEvent => ({
  id: raw.id,
  kind: raw.kind,
  at: raw.at,
  actor: raw.actor,
  changes: raw.changes ?? {},
  supplier: raw.supplier,
})

export interface IHotelConflict {
  fields: Array<keyof IHotelDraft>
  by: IStaffRef | null
  at: string
  card: IHotelCard
}

export const conflictOf = (raw: IHotelConflictRaw): IHotelConflict => ({
  fields: raw.fields as Array<keyof IHotelDraft>,
  by: raw.updated_by,
  at: raw.updated_at,
  card: HotelCard.fromRaw<HotelCard, IHotelRaw, IHotelCard>(raw.card).toObject(),
})
