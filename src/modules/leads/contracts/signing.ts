import type { SnapshotChange } from '~/modules/account/contracts/signing'

/**
 * @author Javlon Khalimjonov
 */
export type ReadinessCode =
  | 'closed'
  | 'esim'
  | 'no_phone'
  | 'no_services'
  | 'no_price'
  | 'no_dates'
  | 'no_travellers'
  | 'traveller_name'
  | 'traveller_birth'
  | 'passport_missing'
  | 'passport_expiry'
  | 'no_terms'
  | 'terms_too_long'
  | 'terms_operator'

export interface IReadinessIssue {
  code: ReadinessCode
  traveller?: string
  term?: string
}

export interface IOrderTravellerRaw {
  id: string
  first_name: string
  last_name: string
  birth_date: string | null
  gender: string
  citizenship: string
  passport_number: string
  passport_expires_at: string | null
  source_traveller_id: string | null
}

export interface IOrderTravellerDraft {
  key: string
  firstName: string
  lastName: string
  birthDate: string
  citizenship: string
  passportNumber: string
  passportExpiresAt: string
  sourceTravellerId: string | null
}

export type SignatureStatus = 'sent' | 'signed' | 'superseded' | 'withdrawn'

export interface IStaffSignature {
  id: string
  version: number
  status: SignatureStatus
  sent_at: string
  signed_at: string | null
  closed_at: string | null
  total_uzs: number | null
  deposit_uzs: number | null
  document_id: string | null
  changes: SnapshotChange[]
  signer: { phone: string, channel: string, ip: string } | null
}

export interface IStaffSigning {
  readiness: IReadinessIssue[]
  travellers: IOrderTravellerRaw[]
  terms: string
  terms_source: 'order' | 'template' | 'none'
  current: IStaffSignature | null
  history: IStaffSignature[]
  paper_allowed: boolean
  online: boolean
}
