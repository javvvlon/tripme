/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const HOTEL_ROLES = ['MANAGER', 'ADMIN'] as const

export const MATCH_TABS = ['pending', 'auto', 'confirmed', 'not_hotel'] as const
export type MatchState = typeof MATCH_TABS[number]

export const HOTEL_SECTIONS = ['main', 'photos', 'amenities', 'texts', 'operators', 'history'] as const
export type HotelSection = typeof HOTEL_SECTIONS[number]

export const HOTEL_LOCALES = ['ru', 'uz', 'en'] as const
export type HotelLocale = typeof HOTEL_LOCALES[number]

export const HOTEL_KINDS = ['hotel', 'boutique', 'apart', 'villa'] as const
export type HotelKind = typeof HOTEL_KINDS[number]

export type HotelStatus = 'draft' | 'published'

export const PHOTO_CATEGORIES = ['territory', 'rooms', 'beach', 'pools', 'food', 'kids', 'spa', 'other'] as const
export type PhotoCategory = typeof PHOTO_CATEGORIES[number]

export const SUITS_FOR = ['families', 'couples', 'adults_only', 'youth', 'quiet', 'business'] as const

export const BEACH_LINES = ['1', '2', '3', 'none'] as const

export const BEACH_TYPES = ['sand', 'pebble', 'sand_pebble', 'platform', 'pontoon'] as const

export const AMENITY_GROUPS = ['water', 'kids', 'wellness', 'service'] as const
export type AmenityGroup = typeof AMENITY_GROUPS[number]

export const COMPLETENESS_CHECKS = ['basics', 'place', 'pin', 'photo', 'photos', 'short', 'about', 'amenities', 'beach', 'translations'] as const
export type CompletenessCheck = typeof COMPLETENESS_CHECKS[number]

export const PUBLISH_CHECKS: CompletenessCheck[] = ['basics', 'place', 'pin', 'photos', 'short']

export const MIN_PHOTOS = 5

export const MAX_PHOTOS = 60

export const MAX_TOP_AMENITIES = 6

export const SHORT_MAX = 160

export const ABOUT_MAX = 3000

export type AmenityValue = true | number | string

export interface IAmenityDef {
  key: string
  group: AmenityGroup
  value: 'flag' | 'count' | 'text'
}

export interface IHotelPhoto {
  url: string
  category: PhotoCategory
  caption: Partial<Record<HotelLocale, string>>
}

export interface IHotelText {
  short: string
  about: string
}

export interface ICompleteness {
  score: number
  total: number
  missing: CompletenessCheck[]
}

export interface ICountry {
  slug: string
  label: string
}

export interface IStaffRef {
  id: string
  name: string
}

export interface IHotelBriefRaw {
  id: string
  name: string
  stars: number | null
  kind: HotelKind
  resort: string
  cover: string | null
  photos: number
}

export interface IHotelRowRaw {
  id: string
  name: string
  stars: number | null
  kind: HotelKind
  country: string
  country_label: string
  resort: string
  status: HotelStatus
  archived_at: string | null
  cover: string | null
  photos: number
  completeness: ICompleteness
  demand: number
  operators: number
  updated_by: IStaffRef | null
  updated_at: string
}

export interface IHotelPageRaw {
  items: IHotelRowRaw[]
  total: number
  page: number
  per_page: number
  pages: number
  countries: ICountry[]
}

export interface IHotelStatsRaw {
  total: number
  published: number
  no_photos: number
  pending: number
  auto: number
  coverage: { seen: number, shown: number, percent: number }
}

export interface IHotelOptionsRaw {
  amenities: IAmenityDef[]
  countries?: ICountry[]
}

export interface ILinkedSupplierRaw {
  id: string
  operator: string
  code: string
  name: string
  stars: number | null
  resort: string
  state: MatchState
  score: number | null
  demand: number
  last_seen_at: string
}

export interface IHotelRaw {
  id: string
  name: string
  alt_names: string[]
  kind: HotelKind
  stars: number | null
  country: string
  country_label: string
  resort: string
  address: string
  lat: number | null
  lng: number | null
  airport: string
  airport_km: number | null
  transfer_min: number | null
  check_in: string
  check_out: string
  opened_year: number | null
  renovated_year: number | null
  suits_for: string[]
  amenities: Record<string, AmenityValue>
  top_amenities: string[]
  beach_line: string
  beach_type: string
  beach_m: number | null
  territory_ha: number | null
  photos: IHotelPhoto[]
  texts: Partial<Record<HotelLocale, IHotelText>>
  status: HotelStatus
  published_at: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
  updated_by: IStaffRef | null
  completeness: ICompleteness
  problems: CompletenessCheck[]
  demand: number
  suppliers: ILinkedSupplierRaw[]
}

export interface IHotelDraft {
  name: string
  altNames: string[]
  kind: HotelKind
  stars: number | null
  country: string
  resort: string
  address: string
  lat: number | null
  lng: number | null
  airport: string
  airportKm: number | null
  transferMin: number | null
  checkIn: string
  checkOut: string
  openedYear: number | null
  renovatedYear: number | null
  suitsFor: string[]
  amenities: Record<string, AmenityValue>
  topAmenities: string[]
  beachLine: string
  beachType: string
  beachM: number | null
  territoryHa: number | null
  photos: IHotelPhoto[]
  texts: Record<HotelLocale, IHotelText>
}

export interface ILinkedSupplier {
  id: string
  operator: string
  code: string
  name: string
  stars: number | null
  resort: string
  state: MatchState
  score: number | null
  demand: number
  lastSeenAt: string
}

export interface IHotelRow {
  id: string
  name: string
  stars: number | null
  kind: HotelKind
  countryLabel: string
  resort: string
  status: HotelStatus
  archivedAt: string | null
  cover: string | null
  photos: number
  completeness: ICompleteness
  demand: number
  operators: number
  updatedBy: IStaffRef | null
  updatedAt: string
}

export interface IHotelPage {
  items: IHotelRow[]
  total: number
  pages: number
  countries: ICountry[]
}

export interface IHotelStats {
  total: number
  published: number
  noPhotos: number
  pending: number
  auto: number
  coverage: { seen: number, shown: number, percent: number }
}

export interface IHotelBrief {
  id: string
  name: string
  stars: number | null
  kind: HotelKind
  resort: string
  cover: string | null
  photos: number
}

export interface IMatchReason {
  kind: 'name' | 'resort' | 'stars' | 'distance'
  ok: boolean
  meters?: number
}

export interface ISupplierSampleRaw {
  rooms?: string[]
  meals?: string[]
  price?: number | null
}

export interface ISupplierHotelRaw {
  id: string
  operator: string
  code: string
  name: string
  suggested_name: string
  stars: number | null
  kind: string | null
  country: string
  country_label: string
  resort: string
  lat: number | null
  lng: number | null
  sample: ISupplierSampleRaw
  catalog_only?: boolean
  state: MatchState
  score: number | null
  hotel_id: string | null
  demand: number
  first_seen_at: string
  last_seen_at: string
  skipped_until: string | null
  best?: (IHotelBriefRaw & { score: number, exact: boolean }) | null
  hotel?: (IHotelBriefRaw & { lat?: number | null, lng?: number | null, score?: number, reasons?: IMatchReason[] }) | null
}

export interface IHotelLookup {
  operators: number
  answered: number
  found: number
  added: number
}

export interface IMatchPageRaw {
  items: ISupplierHotelRaw[]
  total: number
  page: number
  per_page: number
  pages: number
  countries: ICountry[]
  lookup?: IHotelLookup | null
}

export interface IMatchCandidateRaw extends IHotelBriefRaw {
  lat: number | null
  lng: number | null
  status: HotelStatus
  score: number
  exact: boolean
  reasons: IMatchReason[]
}

export interface IMatchDetailRaw extends ISupplierHotelRaw {
  candidates: IMatchCandidateRaw[]
  siblings: Array<{ id: string, operator: string, code: string, name: string, state: MatchState, hotel_id: string | null }>
}

export interface ISupplierHotel {
  id: string
  operator: string
  code: string
  name: string
  suggestedName: string
  stars: number | null
  country: string
  countryLabel: string
  resort: string
  lat: number | null
  lng: number | null
  rooms: string[]
  meals: string[]
  price: number | null
  state: MatchState
  score: number | null
  hotelId: string | null
  demand: number
  lastSeenAt: string
  catalogOnly: boolean
  best: (IHotelBrief & { score: number, exact: boolean }) | null
  hotel: (IHotelBrief & { reasons: IMatchReason[] }) | null
}

export interface IMatchCandidate extends IHotelBrief {
  status: HotelStatus
  score: number
  exact: boolean
  reasons: IMatchReason[]
}

export interface IMatchDetail extends ISupplierHotel {
  candidates: IMatchCandidate[]
  siblings: Array<{ id: string, operator: string, code: string, name: string, state: MatchState, hotelId: string | null }>
}

export interface IMatchPage {
  items: ISupplierHotel[]
  total: number
  pages: number
  countries: ICountry[]
  lookup: IHotelLookup | null
}

export interface IHotelPublicRaw {
  id: string
  name: string
  kind: HotelKind
  stars: number | null
  country: string
  country_label: string
  resort: string
  address: string
  lat: number | null
  lng: number | null
  airport: string
  airport_km: number | null
  transfer_min: number | null
  check_in: string
  check_out: string
  opened_year: number | null
  renovated_year: number | null
  suits_for: string[]
  amenities: Record<string, AmenityValue>
  top_amenities: string[]
  beach_line: string
  beach_type: string
  beach_m: number | null
  territory_ha: number | null
  photos: IHotelPhoto[]
  texts: Partial<Record<HotelLocale, IHotelText>>
}

export const HOTEL_EVENT_KINDS = ['created', 'updated', 'published', 'unpublished', 'archived', 'restored', 'linked', 'confirmed', 'unlinked'] as const
export type HotelEventKind = typeof HOTEL_EVENT_KINDS[number]

export interface IHotelChange {
  from: unknown
  to: unknown
}

export interface IHotelEventSupplier {
  id: string
  operator: string
  code: string
  name: string
}

export interface IHotelEventRaw {
  id: string
  kind: HotelEventKind
  at: string
  actor: IStaffRef | null
  changes: Record<string, IHotelChange>
  supplier: IHotelEventSupplier | null
}

export interface IHotelEvent {
  id: string
  kind: HotelEventKind
  at: string
  actor: IStaffRef | null
  changes: Record<string, IHotelChange>
  supplier: IHotelEventSupplier | null
}

export interface IHotelConflictRaw {
  code: 'conflict'
  fields: string[]
  updated_by: IStaffRef | null
  updated_at: string
  card: IHotelRaw
}

export const IMPORT_MAX_ROWS = 300

export type ImportAction = 'create' | 'update' | 'invalid'

export type ImportResultStatus = 'created' | 'updated' | 'unchanged' | 'failed'

export interface IImportNote {
  code: string
  field?: string
  values?: string[]
  row?: number
}

export interface IImportChange {
  field: string
  from: unknown
  to: unknown
  overwrite: boolean
}

export interface IImportTargetRaw {
  id: string
  name: string
  stars: number | null
  resort: string
  country_label: string
  status: HotelStatus
  archived: boolean
}

export interface IImportSimilarRaw extends IImportTargetRaw {
  score: number
  changes: IImportChange[]
}

export interface IImportRowRaw {
  index: number
  name: string
  stars: number | null
  kind: HotelKind | null
  resort: string
  country: string
  country_label: string
  action: ImportAction
  target: IImportTargetRaw | null
  similar: IImportSimilarRaw | null
  changes: IImportChange[]
  locales: string[]
  warnings: IImportNote[]
  errors: IImportNote[]
}

export interface IImportPreviewRaw {
  token: string
  expires_at: string
  rows: IImportRowRaw[]
}

export interface IImportResultRaw {
  index: number
  status: ImportResultStatus
  hotel_id: string | null
  name: string
  code?: string
  fields?: string[]
}

export interface IImportSummaryRaw {
  results: IImportResultRaw[]
  created: number
  updated: number
  unchanged: number
  failed: number
}

export interface IImportTarget {
  id: string
  name: string
  stars: number | null
  resort: string
  countryLabel: string
  status: HotelStatus
  archived: boolean
}

export interface IImportSimilar extends IImportTarget {
  score: number
  changes: IImportChange[]
}

export interface IImportRow {
  index: number
  name: string
  stars: number | null
  kind: HotelKind | null
  resort: string
  country: string
  countryLabel: string
  action: ImportAction
  target: IImportTarget | null
  similar: IImportSimilar | null
  changes: IImportChange[]
  locales: string[]
  warnings: IImportNote[]
  errors: IImportNote[]
}

export interface IImportPreview {
  token: string
  expiresAt: string
  rows: IImportRow[]
}

export interface IImportResult {
  index: number
  status: ImportResultStatus
  hotelId: string | null
  name: string
  code: string
  fields: string[]
}

export interface IImportSummary {
  results: IImportResult[]
  created: number
  updated: number
  unchanged: number
  failed: number
}

export interface IImportCommit {
  token: string
  rows: Array<{ index: number, similar: boolean }>
  overwrite: boolean
}
