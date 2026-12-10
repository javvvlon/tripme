/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const PAYMENT_DIRECTIONS = ['customer_in', 'customer_refund', 'supplier_out', 'supplier_refund'] as const

export type PaymentDirection = typeof PAYMENT_DIRECTIONS[number]

export const CUSTOMER_DIRECTIONS: PaymentDirection[] = ['customer_in', 'customer_refund']

export const PAYMENT_METHODS = ['cash', 'uzcard', 'humo', 'card', 'transfer'] as const

export type PaymentMethod = typeof PAYMENT_METHODS[number] | 'uzum'

export const UZUM_METHOD = 'uzum'

export const PAYMENT_CURRENCIES = ['UZS', 'USD', 'EUR'] as const

export const MIN_DEPOSIT_PERCENT = 30

export type PaymentCurrency = typeof PAYMENT_CURRENCIES[number]

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'overpaid'

export const FISCAL_KINDS = ['advance', 'sale', 'refund'] as const

export type FiscalKind = typeof FISCAL_KINDS[number]

export interface IFiscalRaw {
  kind: FiscalKind
  url: string
  terminal_id: string
  receipt_number: string
  fiscal_sign: string
  issued_at: string | null
  source: string
}

export interface IPaymentRaw {
  uuid: string
  item_id: string | null
  direction: PaymentDirection
  amount: number
  currency: PaymentCurrency
  fx_rate: number
  fx_date: string
  amount_uzs: number
  method: PaymentMethod
  paid_at: string
  note: string
  receipt: { id: string, name: string } | null
  reverses: string | null
  reversed: boolean
  system: boolean
  reference?: string | null
  refunded_uzs?: number | null
  refundable_uzs?: number | null
  fiscal?: IFiscalRaw | null
  fiscal_kind?: FiscalKind | null
  fiscal_missing?: boolean
  recorded_by: string
  created_at: string
}

export interface IBalanceDue {
  date: string
  source: 'manager' | 'default'
  overdue: boolean
}

export interface IFinanceRaw {
  total_uzs: number
  missing_rates: number
  received_uzs: number
  balance_uzs: number
  rates_date: string | null
  rates_basis?: 'operator' | 'contract' | 'cbu' | null
  rates?: Record<string, number>
  overpaid_uzs: number
  paid_to_suppliers_uzs: number | null
  revenue_uzs: number | null
  deposit_percent: number
  deposit_uzs: number
  deposit_met: boolean
  payment_status: PaymentStatus
  legacy_paid: boolean
  balance_due?: IBalanceDue | null
  can_reverse: boolean
  can_replace_fiscal?: boolean
  fiscal_missing?: number
  payments: IPaymentRaw[]
}

export interface IPaymentDraft {
  direction: PaymentDirection
  amount: number | null
  currency: PaymentCurrency
  fxRate: string
  method: PaymentMethod
  paidAt: string
  note: string
  receipt: File | null
  fiscalUrl: string
  fiscalKind: FiscalKind
}

export interface IFiscalDraft {
  kind: FiscalKind
  url: string
}
