import { HotelCard, HotelRow, conflictOf, eventOf, publicViewOf, statsOf } from '../models/Hotel'
import { SupplierHotel } from '../models/SupplierHotel'
import { HotelCreateIntention, HotelImportIntention, HotelIntention } from '../intentions/hotel'
import { importPreviewOf, importSummaryOf } from '../models/HotelImport'
import type { IHotelCard, IHotelConflict, IHotelPublicView } from '../models/Hotel'
import type {
  IAmenityDef, ICountry, IHotelConflictRaw, IHotelDraft, IHotelEvent, IHotelEventRaw, IHotelOptionsRaw, IHotelPage, IHotelPageRaw, IHotelPublicRaw, IHotelRaw, IHotelStats,
  IHotelStatsRaw, IImportCommit, IImportPreview, IImportPreviewRaw, IImportSummary, IImportSummaryRaw, IMatchDetail, IMatchDetailRaw, IMatchPage,
  IMatchPageRaw, MatchState,
} from '../contracts/hotels'
import type { AnyObject } from '~/shared/contracts/data'
import type { IPageQuery } from '~/shared/contracts/pagination'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IHotelListFilter {
  q: string
  country: string
}

export interface IMatchFilter {
  state: MatchState
  q: string
  country: string
}

const card = (raw: IHotelRaw): IHotelCard => HotelCard.fromRaw<HotelCard, IHotelRaw, IHotelCard>(raw).toObject()

export const useHotelsRepository = () => {
  const http = useHttp()

  const page = async (filter: IHotelListFilter, paging: IPageQuery): Promise<IHotelPage> => {
    const params: AnyObject = { page: String(paging.page), per_page: String(paging.perPage) }

    if (filter.q) params.q = filter.q
    if (filter.country) params.country = filter.country

    return HotelRow.page((await http.call<IHotelPageRaw>('Hotels', 'list', params)).data)
  }

  const search = async (q: string, country = ''): Promise<IHotelPage> => page({ q, country }, { page: 1, perPage: 10 })

  const stats = async (): Promise<IHotelStats> => statsOf((await http.call<IHotelStatsRaw>('Hotels', 'stats')).data)

  const options = async (): Promise<{ amenities: IAmenityDef[], countries: ICountry[] }> => {
    const raw = (await http.call<IHotelOptionsRaw>('Hotels', 'options')).data

    return { amenities: raw.amenities, countries: raw.countries ?? [] }
  }

  const create = async (draft: { name: string, country: string, stars: number | null, resort: string }): Promise<IHotelCard> => {
    const body = new HotelCreateIntention().toRequest(draft)

    return card((await http.call<IHotelRaw>('Hotels', 'create', {}, body as AnyObject)).data)
  }

  const one = async (id: string): Promise<IHotelCard> => card((await http.call<IHotelRaw>('Hotels', 'one', { id })).data)

  const update = async (id: string, changes: Partial<IHotelDraft>, base: Partial<IHotelDraft>, force = false): Promise<IHotelCard> => {
    const intention = new HotelIntention()
    const body = { ...intention.toRequest(changes), base: intention.toRequest(base), force }

    return card((await http.call<IHotelRaw>('Hotels', 'update', { id }, body as AnyObject)).data)
  }

  const conflictIn = (caught: unknown): IHotelConflict | null => {
    const failure = caught as { status?: number, data?: Partial<IHotelConflictRaw> }

    return failure?.status === 409 && failure.data?.code === 'conflict' && failure.data.card ? conflictOf(failure.data as IHotelConflictRaw) : null
  }

  const act = async (action: 'publish' | 'unpublish' | 'archive' | 'restore', id: string): Promise<IHotelCard> =>
    card((await http.call<IHotelRaw>('Hotels', action, { id }, {})).data)

  const remove = async (id: string): Promise<void> => {
    await http.call('Hotels', 'remove', { id })
  }

  const history = async (id: string): Promise<IHotelEvent[]> =>
    (await http.call<IHotelEventRaw[]>('Hotels', 'history', { id })).data.map(eventOf)

  const upload = async (id: string, file: File): Promise<string> => {
    const body = new FormData()

    body.append('file', file, file.name)

    return (await http.call<{ url: string }>('Hotels', 'upload', { id }, body)).data.url
  }

  const unlink = async (id: string, row: string): Promise<IHotelCard> =>
    card((await http.call<IHotelRaw>('Hotels', 'unlink', { id, row }, {})).data)

  const queue = async (filter: IMatchFilter, paging: IPageQuery): Promise<IMatchPage> => {
    const params: AnyObject = { state: filter.state, page: String(paging.page), per_page: String(paging.perPage) }

    if (filter.q) params.q = filter.q
    if (filter.country) params.country = filter.country

    return SupplierHotel.page((await http.call<IMatchPageRaw>('Hotels', 'queue', params)).data)
  }

  const match = async (id: string): Promise<IMatchDetail> => SupplierHotel.detail((await http.call<IMatchDetailRaw>('Hotels', 'match', { id })).data)

  const link = async (id: string, hotelId: string): Promise<IMatchDetail> =>
    SupplierHotel.detail((await http.call<IMatchDetailRaw>('Hotels', 'link', { id }, { hotel_id: hotelId })).data)

  const decide = async (action: 'confirm' | 'reject' | 'notHotel' | 'restoreRow', id: string): Promise<IMatchDetail> =>
    SupplierHotel.detail((await http.call<IMatchDetailRaw>('Hotels', action, { id }, {})).data)

  const skip = async (id: string): Promise<void> => {
    await http.call('Hotels', 'skip', { id }, {})
  }

  const createFromSupplier = async (id: string): Promise<string> =>
    (await http.call<{ hotel_id: string }>('Hotels', 'createFromSupplier', { id }, {})).data.hotel_id

  const published = async (id: string, locale: string): Promise<IHotelPublicView> =>
    publicViewOf((await http.call<IHotelPublicRaw>('Hotels', 'hotel', { id })).data, locale)

  const importPreview = async (hotels: unknown[]): Promise<IImportPreview> => {
    const body = new FormData()

    body.append('file', new Blob([JSON.stringify({ hotels })], { type: 'application/json' }), 'hotels.json')

    return importPreviewOf((await http.call<IImportPreviewRaw>('Hotels', 'importPreview', {}, body)).data)
  }

  const importCommit = async (input: IImportCommit): Promise<IImportSummary> =>
    importSummaryOf((await http.call<IImportSummaryRaw>('Hotels', 'importCommit', {}, new HotelImportIntention().toRequest(input) as AnyObject)).data)

  const importFailure = (caught: unknown): { code: string, max?: number } | null => {
    const data = (caught as { data?: { code?: unknown, max?: unknown } } | null)?.data

    return typeof data?.code === 'string' ? { code: data.code, max: typeof data.max === 'number' ? data.max : undefined } : null
  }

  return {
    page, search, stats, options, create, one, update, conflictIn, act, remove, history, upload, unlink, queue, match, link, decide, skip, createFromSupplier, published,
    importPreview, importCommit, importFailure,
  }
}
