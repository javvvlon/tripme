import { PhoneLoginFailure } from '~/modules/auth/contracts/auth'
import type { PhoneLoginError } from '~/modules/auth/models/PhoneLoginError'
import { formatCountdown } from '~/shared/utils/format'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const usePhoneFailureText = () => {
  const { t } = useI18n()

  return (failure: PhoneLoginError, fallback: string, wait = 0, emailFallback = false): string => {
    if (failure.isLocked()) return t('auth.phoneLogin.errors.locked', { time: formatCountdown(wait > 0 ? wait : failure.get('retryAfter') ?? 0) })

    switch (failure.get('failure')) {
      case PhoneLoginFailure.InvalidPhone: return t('auth.phoneLogin.errors.invalidPhone')
      case PhoneLoginFailure.PhoneNotUz: return t('auth.phoneLogin.errors.phoneNotUz')
      case PhoneLoginFailure.TooManyRequests:
        return failure.get('retryAfter') && wait > 0 && wait < 3600
          ? t('auth.phoneLogin.errors.tooManyRequests', { time: formatCountdown(wait) })
          : t('auth.phoneLogin.errors.tooManyRequestsLater')
      case PhoneLoginFailure.SmsUnavailable:
        return t(emailFallback ? 'auth.phoneLogin.errors.smsUnavailableEmail' : 'auth.phoneLogin.errors.smsUnavailable')
      case PhoneLoginFailure.CodeExpired: return t('auth.phoneLogin.errors.codeExpired')
      case PhoneLoginFailure.TooManyAttempts: return t('auth.phoneLogin.errors.tooManyAttempts')
      case PhoneLoginFailure.ConsentRequired: return t('auth.phoneLogin.errors.consentRequired')
      case PhoneLoginFailure.Deactivated: return t('auth.errors.deactivated')
      case PhoneLoginFailure.PhoneAmbiguous: return t('auth.phoneLogin.errors.phoneAmbiguous')
      case PhoneLoginFailure.TestNumber: return t('auth.phoneLogin.errors.testNumber')
      case PhoneLoginFailure.EmailLoginDisabled: return t('auth.phoneLogin.errors.emailLoginDisabled')
      case PhoneLoginFailure.PhoneTaken: return t('account.phone.errors.taken')
      case PhoneLoginFailure.PhoneUnchanged: return t('account.phone.errors.unchanged')
      case PhoneLoginFailure.NoPhone:
      case PhoneLoginFailure.CodeRequired: return t('account.delete.needPhone')
      case PhoneLoginFailure.InvalidCode: {
        const left = failure.get('attemptsLeft')

        if (left === null) return t('auth.phoneLogin.errors.invalidCodeGeneric')

        return left > 0 ? t('auth.phoneLogin.errors.invalidCode', { n: left }) : t('auth.phoneLogin.errors.invalidCodeLast')
      }
      default: return fallback
    }
  }
}
