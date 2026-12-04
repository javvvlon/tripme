import { Model } from '~/shared/helpers/model'
import type { ISigningError, SigningFailure } from '~/modules/account/contracts/signing'

/**
 * @author Javlon Khalimjonov
 */
export interface ISigningErrorRaw {
  status?: number
  data?: {
    code?: string
    attempts_left?: number
    retry_after?: number
    message?: string | string[]
  }
}

const FAILURES = new Set<string>([
  'invalid_code', 'code_expired', 'too_many_attempts', 'too_many_requests', 'order_changed', 'legal_changed',
  'legal_missing', 'not_pending', 'no_phone', 'sms_unavailable', 'consents_required',
])

const count = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)

export class SigningError extends Model<ISigningError> {
  protected static override mapRaw(raw: ISigningErrorRaw | null | undefined): ISigningError {
    const code = raw?.data?.code ?? ''
    const message = raw?.data?.message

    return {
      failure: FAILURES.has(code) ? (code as SigningFailure) : 'unknown',
      status: raw?.status ?? 0,
      attemptsLeft: count(raw?.data?.attempts_left),
      retryAfter: count(raw?.data?.retry_after),
      message: Array.isArray(message) ? message.join(' ') : message ?? '',
    }
  }

  public is(...failures: SigningFailure[]): boolean {
    return failures.includes(this.get('failure'))
  }
}
