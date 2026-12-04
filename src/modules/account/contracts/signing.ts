/**
 * @author Javlon Khalimjonov
 */
export interface ISigningService {
  kind: string
  title: string
  start: string | null
  end: string | null
  amount: number | null
  currency: string
}

export interface ISigningTraveller {
  first_name: string
  last_name: string
  birth_date: string | null
  citizenship: string
  passport_number: string
  passport_expires_at: string | null
}

export interface ISigningSnapshot {
  v: number
  order: { id: string, ref: string }
  client: { name: string }
  trip: { country: string, hotel: string, check_in: string | null, return_date: string | null, nights: number, adults: number, children: number }
  services: ISigningService[]
  travellers: ISigningTraveller[]
  deposit_percent: number | null
  balance_due: string | null
  cancellation_terms: string
}

export type SnapshotChange = 'dates' | 'hotel' | 'services' | 'prices' | 'travellers' | 'deposit' | 'balance_due' | 'terms'

export type ClientSigningState = 'none' | 'sent' | 'changed' | 'signed'

export interface ILegalVersion {
  id: string
  version: number
  title: string
}

export interface IClientSignature {
  id: string
  version: number
  sent_at: string
  snapshot: ISigningSnapshot
  total_uzs: number | null
  deposit_uzs: number | null
  changes: SnapshotChange[]
  previous: ISigningSnapshot | null
}

export interface IClientSigning {
  state: ClientSigningState
  signature: IClientSignature | null
  signed: { at: string, document_id: string | null } | null
  legal: { offer: ILegalVersion | null, privacy: ILegalVersion | null }
  phone: string
}

export interface ISignCodeSent {
  sent: boolean
  resend_in: number
  length: number
}

export interface ISignDraft {
  signatureId: string
  code: string
  privacy: boolean
  offer: boolean
  offerVersionId: string
  privacyVersionId: string
}

export type SigningFailure =
  | 'invalid_code'
  | 'code_expired'
  | 'too_many_attempts'
  | 'too_many_requests'
  | 'order_changed'
  | 'legal_changed'
  | 'legal_missing'
  | 'not_pending'
  | 'no_phone'
  | 'sms_unavailable'
  | 'consents_required'
  | 'unknown'

export interface ISigningError {
  failure: SigningFailure
  status: number
  attemptsLeft: number | null
  retryAfter: number | null
  message: string
}
