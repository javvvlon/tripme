import { Model } from '~/shared/helpers/model'
import { PhoneLoginFailure } from '~/modules/auth/contracts/auth'
import type { IPhoneLoginError } from '~/modules/auth/contracts/auth'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IPhoneLoginErrorRaw {
  status?: number
  data?: {
    code?: string
    attempts_left?: number
    retry_after?: number
    reason?: string
  }
}

const FAILURES = new Set<string>(Object.values(PhoneLoginFailure))

const count = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)

export class PhoneLoginError extends Model<IPhoneLoginError> {
  protected static override mapRaw(raw: IPhoneLoginErrorRaw | null | undefined): IPhoneLoginError {
    const code = raw?.data?.code ?? ''
    const attemptsLeft = count(raw?.data?.attempts_left)
    const retryAfter = count(raw?.data?.retry_after)

    return {
      failure: FAILURES.has(code) ? (code as PhoneLoginFailure) : PhoneLoginFailure.Unknown,
      status: raw?.status ?? 0,
      attemptsLeft,
      retryAfter,
      locked: Boolean(retryAfter) && (raw?.data?.reason === 'locked' || (code === PhoneLoginFailure.InvalidCode && attemptsLeft === 0)),
    }
  }

  public is(...failures: PhoneLoginFailure[]): boolean {
    return failures.includes(this.get('failure'))
  }

  public isLocked(): boolean {
    return this.get('locked')
  }

  public waits(): boolean {
    return this.isLocked() || (this.is(PhoneLoginFailure.TooManyRequests) && Boolean(this.get('retryAfter')))
  }
}
