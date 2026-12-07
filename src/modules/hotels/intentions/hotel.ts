import { HOTEL_LOCALES } from '../contracts/hotels'
import type { IHotelDraft, IImportCommit } from '../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const FIELDS: Record<keyof IHotelDraft, string> = {
  name: 'name',
  altNames: 'alt_names',
  kind: 'kind',
  stars: 'stars',
  country: 'country',
  resort: 'resort',
  address: 'address',
  lat: 'lat',
  lng: 'lng',
  airport: 'airport',
  airportKm: 'airport_km',
  transferMin: 'transfer_min',
  checkIn: 'check_in',
  checkOut: 'check_out',
  openedYear: 'opened_year',
  renovatedYear: 'renovated_year',
  suitsFor: 'suits_for',
  amenities: 'amenities',
  topAmenities: 'top_amenities',
  beachLine: 'beach_line',
  beachType: 'beach_type',
  beachM: 'beach_m',
  territoryHa: 'territory_ha',
  photos: 'photos',
  texts: 'texts',
}

export class HotelIntention {
  toRequest(changes: Partial<IHotelDraft>): Record<string, unknown> {
    const body: Record<string, unknown> = {}

    for (const [key, value] of Object.entries(changes) as Array<[keyof IHotelDraft, unknown]>) {
      if (key === 'texts') {
        const texts = value as IHotelDraft['texts']

        body.texts = Object.fromEntries(HOTEL_LOCALES.map(locale => [locale, { short: texts[locale].short, about: texts[locale].about }]))
      }
      else {
        body[FIELDS[key]] = value
      }
    }

    return body
  }
}

export class HotelCreateIntention {
  toRequest(draft: { name: string, country: string, stars: number | null, resort: string }) {
    return {
      name: draft.name.trim(),
      country: draft.country,
      stars: draft.stars,
      resort: draft.resort.trim(),
    }
  }
}

export class HotelImportIntention {
  toRequest(input: IImportCommit) {
    return {
      token: input.token,
      overwrite: input.overwrite,
      rows: input.rows.map(row => (row.similar ? { index: row.index, as: 'similar' } : { index: row.index })),
    }
  }
}
