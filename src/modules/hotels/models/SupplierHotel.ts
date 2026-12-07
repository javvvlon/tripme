import { Model } from '~/shared/helpers/model'
import { briefOf } from './Hotel'
import type { IMatchDetail, IMatchDetailRaw, IMatchPage, IMatchPageRaw, ISupplierHotel, ISupplierHotelRaw } from '../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export class SupplierHotel extends Model<ISupplierHotel> {
  protected static override mapRaw(raw: ISupplierHotelRaw): ISupplierHotel {
    return {
      id: raw.id,
      operator: raw.operator,
      code: raw.code,
      name: raw.name,
      suggestedName: raw.suggested_name,
      stars: raw.stars,
      country: raw.country,
      countryLabel: raw.country_label,
      resort: raw.resort,
      lat: raw.lat,
      lng: raw.lng,
      rooms: raw.sample?.rooms ?? [],
      meals: raw.sample?.meals ?? [],
      price: raw.sample?.price ?? null,
      state: raw.state,
      score: raw.score,
      hotelId: raw.hotel_id,
      demand: raw.demand,
      lastSeenAt: raw.last_seen_at,
      catalogOnly: Boolean(raw.catalog_only),
      best: raw.best ? { ...briefOf(raw.best), score: raw.best.score, exact: raw.best.exact } : null,
      hotel: raw.hotel ? { ...briefOf(raw.hotel), reasons: raw.hotel.reasons ?? [] } : null,
    }
  }

  static page(raw: IMatchPageRaw): IMatchPage {
    return {
      items: raw.items.map(item => SupplierHotel.fromRaw<SupplierHotel, ISupplierHotelRaw, ISupplierHotel>(item).toObject()),
      total: raw.total,
      pages: raw.pages,
      countries: raw.countries,
      lookup: raw.lookup ?? null,
    }
  }

  static detail(raw: IMatchDetailRaw): IMatchDetail {
    return {
      ...SupplierHotel.fromRaw<SupplierHotel, ISupplierHotelRaw, ISupplierHotel>(raw).toObject(),
      candidates: raw.candidates.map(item => ({ ...briefOf(item), status: item.status, score: item.score, exact: item.exact, reasons: item.reasons })),
      siblings: raw.siblings.map(item => ({ id: item.id, operator: item.operator, code: item.code, name: item.name, state: item.state, hotelId: item.hotel_id })),
    }
  }
}
