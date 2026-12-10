/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const LEAD_STATUSES = ['new', 'in_progress', 'quote_sent', 'won', 'rejected'] as const

export const ORDER_STATUSES = [
  'draft', 'requested', 'confirmed', 'issued', 'travelling', 'completed', 'cancelled',
] as const

export type OrderStatus = typeof ORDER_STATUSES[number]

export type OrderHistoryStatus = OrderStatus | 'paid'

export const LEAD_SORTS = [
  'order', 'created', 'client', 'phone', 'tour',
  'dates', 'party', 'price', 'supplier', 'status',
] as const

export type LeadSort = typeof LEAD_SORTS[number]

export type SortDirection = 'asc' | 'desc'

export type LeadStatus = typeof LEAD_STATUSES[number]

export const REJECT_REASONS = ['expensive', 'bought_elsewhere', 'changed_mind', 'unreachable'] as const

export type RejectReason = typeof REJECT_REASONS[number]

export const isRejectReason = (value: unknown): value is RejectReason => REJECT_REASONS.includes(value as RejectReason)

export const LEAD_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  new: ['in_progress', 'quote_sent', 'rejected'],
  in_progress: ['quote_sent', 'won', 'rejected'],
  quote_sent: ['in_progress', 'won', 'rejected'],
  won: ['in_progress', 'rejected'],
  rejected: [],
}

export interface ILeadTrip {
  hotel_name: string
  supplier_name: string
  check_in: string | null
  nights: number
  adults: number
  children: number
  price_amount: number | null
  price_currency: string
  route_from: string
  route_to: string
  kid_ages?: number[]
  [key: string]: unknown
}

export interface ITripRoute {
  from: string
  to: string
  toLabel?: string
  kidAges?: number[]
}

export interface ILeadAccount {
  first_name: string
  last_name: string
  phone: string
  email: string
}

export interface ILeadRelated {
  uuid: string
  ref: string
  status: LeadStatus
  visible: boolean
  archived_at: string | null
  destination: string
  hotel_name: string
  check_in: string | null
  nights: number
  manager_name: string
  orders: Array<{ ref: string, status: OrderStatus }>
  created_at: string
}

export interface ILeadSearchPlace {
  slug: string
  label: string
}

export interface ILeadSearchDestination {
  to: ILeadSearchPlace | null
  country: string
  resort: string
  areas?: string[]
  hotels: Array<{ key: string, name: string, stars: number | null }>
  missing_hotels: string[]
  note: string
}

export interface ILeadSearchPlan {
  from: ILeadSearchPlace | null
  to: ILeadSearchPlace | null
  country: string
  resort: string
  date_from: string
  date_to: string
  dates_assumed: boolean
  nights: number | null
  adults: number
  kid_ages: number[]
  ages_assumed: boolean
  crowded: boolean
  hotels: Array<{ key: string, name: string, stars: number | null }>
  missing_hotels: string[]
  stars: number[]
  meals: string[]
  budget: { amount: number, currency: string, basis: 'person' | 'total' | '' } | null
  note: string
  destinations?: ILeadSearchDestination[]
}

export interface ILeadRaw {
  uuid: string
  archived_at?: string | null
  /** Only on the archive lists: money was recorded, so it can't be deleted. */
  has_payments?: boolean
  order_id: number
  ref: string
  first_response_at: string | null
  consent_at: string | null
  source: 'site' | 'manual'
  status: LeadStatus
  reject_reason: string
  channel: string
  user_id: string | null
  account?: ILeadAccount | null
  destination: string
  planned_dates: string
  party_size: number
  budget_amount: number | null
  budget_currency: string
  manager_id: string | null
  manager_name: string
  first_name: string
  last_name: string
  phone: string
  comment: string
  locale: string
  hotel_name: string
  supplier_name: string
  check_in: string | null
  nights: number
  adults: number
  children: number
  children_ages?: number[]
  price_amount: number | null
  price_currency: string
  route_from: string
  route_to: string
  trip: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface ILeadDraft {
  firstName: string
  lastName: string
  phone: string
  comment: string
  consent?: boolean
}

export interface ILeadManualDraft {
  firstName: string
  lastName: string
  phone: string
  comment: string
}

export const emptyManualDraft = (): ILeadManualDraft => ({
  firstName: '',
  lastName: '',
  phone: '',
  comment: '',
})

export interface IOrderRaw {
  uuid: string
  archived_at?: string | null
  /** Only on the archive lists: money was recorded, so it can't be deleted. */
  has_payments?: boolean
  client_id?: string | null
  order_no: number
  ref: string
  cancel_reason: string
  lead_id: string
  status: OrderStatus
  traveller_name: string
  country: string
  deal_date: string | null
  return_date: string | null
  manager_id: string | null
  manager_name: string
  branch: string
  supplier_order_id: string
  passport_id: string
  passport_expires_at: string | null
  hotel_name: string
  supplier_name: string
  check_in: string | null
  nights: number
  adults: number
  children: number
  price_amount: number | null
  price_currency: string
  trip: Record<string, unknown>
  items: IOrderItemRaw[]
  payment_status: 'unpaid' | 'partial' | 'paid' | 'overpaid'
  balance_uzs: number
  deposit_percent: number | null
  legacy_paid: boolean
  contract_signed_at: string | null
  confirmation: IOrderConfirmation
  note: string
  created_at: string
  updated_at: string
}

export type ConfirmationCheck = 'suppliers' | 'contract' | 'deposit' | 'passport'

export interface IOrderConfirmation {
  suppliers: { ok: boolean, pending: string[] }
  contract: { ok: boolean, signed_at: string | null }
  deposit: { ok: boolean, received_uzs: number, deposit_uzs: number, legacy: boolean }
  passport: { ok: boolean, problem: 'missing' | 'expired' | 'short' | null }
  checks?: ConfirmationCheck[]
  missing: ConfirmationCheck[]
  ready: boolean
  mode: 'warn' | 'enforce'
  request?: { ready: boolean, missing: ConfirmationCheck[] }
}

export const ORDER_ITEM_KINDS = ['package', 'flight', 'hotel', 'transfer', 'insurance', 'excursion', 'visa', 'esim', 'lounge'] as const

export type OrderItemKind = typeof ORDER_ITEM_KINDS[number]

export const MANUAL_ITEM_KINDS = ['visa', 'insurance', 'transfer', 'excursion', 'flight', 'hotel', 'lounge'] as const satisfies readonly OrderItemKind[]

export type ManualItemKind = typeof MANUAL_ITEM_KINDS[number]

export const TRACKED_ITEM_KINDS: OrderItemKind[] = ['package', 'flight', 'hotel', 'esim']

export const MAIN_ITEM_KINDS: OrderItemKind[] = ['package', 'esim']

export const ITEM_CURRENCIES = ['USD', 'EUR', 'UZS'] as const

export const GIFT_TIERS = ['basic', 'plus', 'premium'] as const

export type GiftTier = typeof GIFT_TIERS[number]

export interface IGiftLine {
  kind: OrderItemKind
  title: string
  details: Record<string, unknown>
}

export interface IGiftOffer {
  tier: GiftTier
  total_uzs: number
  adults: number
  added: boolean
  lines: IGiftLine[]
}

export type GiftEsimState = 'open' | 'issued' | 'all'

export interface IGiftEsim {
  id: string
  status: OrderItemStatus
  order_id: string
  order_ref: string
  traveller_name: string
  country: string
  check_in: string | null
  data_gb: number
  traveller: number
  manager_name: string
  due: boolean
}

export interface IGiftEsimCounts {
  open: number
  issued: number
  due: number
}

export const isGiftItem = (item: { details?: Record<string, unknown> | null }): boolean => typeof item.details?.gift === 'string'

export interface IOrderItemBody {
  kind: ManualItemKind
  title: string
  supplier_name: string
  service_start: string | null
  service_end: string | null
  price_amount: number
  price_currency: string
  note: string
}

export type OrderItemStatus = 'draft' | 'requested' | 'confirmed' | 'rejected' | 'issued' | 'cancelled'

export interface IOrderItemRaw {
  uuid: string
  position: number
  kind: OrderItemKind
  status: OrderItemStatus
  title: string
  supplier_name: string
  supplier_ref: string
  offer_id: string
  service_start: string | null
  service_end: string | null
  price_amount: number | null
  price_currency: string
  price_uzs: number | null
  cost_amount: number | null
  cost_currency: string
  fx_rate: number | null
  fx_date: string | null
  required_for_confirmation: boolean
  details: Record<string, unknown>
}

export interface IOrderEvent {
  from: OrderHistoryStatus | null
  to: OrderHistoryStatus
  actor_id: string | null
  actor_name: string | null
  at: string
}

export type LeadEventKind = 'created' | 'taken' | 'assigned' | 'status' | 'order_assigned' | 'archived' | 'restored' | 'trip_started' | 'next_request' | 'quote_accepted' | 'quote_declined'

export interface ILeadEvent {
  kind: LeadEventKind
  from: string | null
  to: string | null
  from_name: string | null
  to_name: string | null
  subject: string | null
  actor_id: string | null
  actor_name: string | null
  at: string
}

export interface IStaffMember {
  uuid: string
  name: string
  role: string
}

export type ManagerFilter = 'all' | 'me' | 'none' | string

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ['requested', 'cancelled'],
  requested: ['confirmed', 'draft', 'cancelled'],
  confirmed: ['issued', 'requested', 'cancelled'],
  issued: ['travelling', 'cancelled'],
  travelling: ['completed'],
  completed: [],
  cancelled: [],
}

export const PASSPORT_CHECKED: OrderStatus[] = ['confirmed', 'issued', 'travelling']

export const PASSPORT_MARGIN_MONTHS = 6

export const RESPONSE_SLA_MINUTES = 5

export type DocumentKind = 'offer' | 'invoice' | 'attachment' | 'contract' | 'voucher' | 'client_upload'

export interface IOrderDocument {
  id: string
  order_id: string
  kind: DocumentKind
  name: string
  size: number
  created_at: string
}
