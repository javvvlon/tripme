import { useAuthRepository } from '~/modules/auth/repositories/auth.repository'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { useAuthDestination } from '~/modules/auth/hooks/use-authorize'
import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { usePhoneFailureText } from '~/modules/auth/hooks/use-phone-failure'
import { PhoneLoginError } from '~/modules/auth/models/PhoneLoginError'
import { PhoneLoginFailure } from '~/modules/auth/contracts/auth'
import { isCompletePhone, isInternationalPhone, phoneLabel, toE164 } from '~/shared/helpers/phone'
import { CODE_CLEAR_DELAY, DEFAULT_CODE_LENGTH, PHONE_LOGIN_STEPS, SECOND } from './PhoneLogin.config'
import type { PhoneLoginStep } from './PhoneLogin.config'
import { useAboutForm } from './PhoneLogin.form'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const asFailure = (error: unknown): PhoneLoginError =>
  error instanceof PhoneLoginError ? error : PhoneLoginError.fromRaw({ status: 0 })

const NEEDS_NEW_CODE = [PhoneLoginFailure.CodeExpired, PhoneLoginFailure.TooManyAttempts]

export const usePhoneLogin = (emailFallback: () => boolean) => {
  const { t, locale } = useI18n()
  const { sendPhoneCode, verifyPhone, saveProfile } = useAuthRepository()
  const { user, enter } = useAuthSession()
  const { email: emailDelivery } = useCapabilities()
  const proceed = useAuthDestination()
  const about = useAboutForm()
  const describe = usePhoneFailureText()

  const step = ref<PhoneLoginStep>('phone')
  const phone = ref('')
  const consent = ref(false)
  const code = ref('')
  const codeLength = ref(DEFAULT_CODE_LENGTH)
  const sentTo = ref('')
  const resendAt = ref(0)
  const retryAt = ref(0)
  const now = ref(Date.now())

  const pending = ref(false)
  const resending = ref(false)
  const phoneTouched = ref(false)
  const consentNeeded = ref(false)
  const askEmail = ref(true)

  const phoneFailure = shallowRef<PhoneLoginError | null>(null)
  const codeFailure = shallowRef<PhoneLoginError | null>(null)
  const aboutError = ref('')

  let ticker: ReturnType<typeof setInterval> | undefined
  let clearTimer: ReturnType<typeof setTimeout> | undefined

  onMounted(() => {
    ticker = setInterval(() => { now.value = Date.now() }, SECOND / 2)
  })

  onBeforeUnmount(() => {
    clearInterval(ticker)
    clearTimeout(clearTimer)
  })

  const secondsUntil = (at: number) => Math.max(0, Math.ceil((at - now.value) / SECOND))

  const stepIndex = computed(() => PHONE_LOGIN_STEPS.indexOf(step.value))
  const phoneComplete = computed(() => isCompletePhone(phone.value))
  const e164 = computed(() => toE164(phone.value))
  const sentLabel = computed(() => phoneLabel(sentTo.value))
  const resendIn = computed(() => secondsUntil(resendAt.value))
  const retryIn = computed(() => secondsUntil(retryAt.value))
  const codeComplete = computed(() => code.value.length === codeLength.value)

  const smsDown = computed(() => Boolean(phoneFailure.value?.is(PhoneLoginFailure.SmsUnavailable) || codeFailure.value?.is(PhoneLoginFailure.SmsUnavailable)))
  const foreign = computed(() => isInternationalPhone(phone.value))
  const codeInvalid = computed(() => Boolean(codeFailure.value?.is(PhoneLoginFailure.InvalidCode, ...NEEDS_NEW_CODE)))

  const phoneFieldError = computed(() => {
    if (foreign.value || phoneFailure.value?.is(PhoneLoginFailure.PhoneNotUz)) return t('auth.phoneLogin.errors.phoneNotUz')
    if (phoneFailure.value?.is(PhoneLoginFailure.InvalidPhone)) return t('auth.phoneLogin.errors.invalidPhone')
    if (phoneTouched.value && !phoneComplete.value) return t('auth.phoneLogin.errors.phone')

    return ''
  })

  const phoneMessage = computed(() => {
    const failure = phoneFailure.value

    if (!failure || failure.is(PhoneLoginFailure.InvalidPhone, PhoneLoginFailure.PhoneNotUz)) return ''
    if (failure.is(PhoneLoginFailure.TooManyRequests) && failure.get('retryAfter') && retryIn.value === 0) return ''

    return describe(failure, t('auth.phoneLogin.errors.sendFailed'), retryIn.value, emailFallback())
  })

  const codeMessage = computed(() => {
    const failure = codeFailure.value

    if (!failure) return ''
    if (failure.is(PhoneLoginFailure.TooManyRequests) && failure.get('retryAfter') && resendIn.value === 0) return ''

    return describe(failure, t('auth.phoneLogin.errors.verifyFailed'), resendIn.value, emailFallback())
  })

  const canSend = computed(() => !pending.value && retryIn.value === 0 && !foreign.value)

  async function send(target: string) {
    const sent = await sendPhoneCode({ phoneNumber: target, locale: locale.value })

    sentTo.value = target
    codeLength.value = sent.length
    resendAt.value = Date.now() + sent.resendIn * SECOND
    now.value = Date.now()
    code.value = ''
    codeFailure.value = null
  }

  function rememberWait(failure: PhoneLoginError, into: Ref<number>) {
    const wait = failure.get('retryAfter')

    if (failure.is(PhoneLoginFailure.TooManyRequests) && wait) {
      into.value = Date.now() + wait * SECOND
      now.value = Date.now()
    }
  }

  async function requestCode() {
    phoneTouched.value = true

    if (!phoneComplete.value || !canSend.value) return

    phoneFailure.value = null

    if (sentTo.value === e164.value && resendIn.value > 0) {
      step.value = 'code'

      return
    }

    pending.value = true

    try {
      await send(e164.value)
      step.value = 'code'
    }
    catch (error) {
      const failure = asFailure(error)

      phoneFailure.value = failure
      rememberWait(failure, retryAt)
    }
    finally {
      pending.value = false
    }
  }

  function forgetCode(delay = CODE_CLEAR_DELAY) {
    clearTimeout(clearTimer)
    clearTimer = setTimeout(() => { code.value = '' }, delay)
  }

  async function verify() {
    if (pending.value || !codeComplete.value || !sentTo.value) return

    pending.value = true
    codeFailure.value = null
    clearTimeout(clearTimer)

    try {
      const result = await verifyPhone({ phoneNumber: sentTo.value, code: code.value, consent: consent.value })
      const signedIn = await enter(result)

      if (result.isNew) {
        about.values.firstName = signedIn.get('firstName') ?? ''
        about.values.lastName = signedIn.get('lastName') ?? ''
        askEmail.value = emailDelivery.value && !signedIn.hasEmail()
        step.value = 'about'

        return
      }

      await proceed(signedIn)
    }
    catch (error) {
      const failure = asFailure(error)

      codeFailure.value = failure

      if (failure.is(PhoneLoginFailure.ConsentRequired)) {
        consentNeeded.value = true

        return
      }

      const exhausted = failure.is(...NEEDS_NEW_CODE) || (failure.is(PhoneLoginFailure.InvalidCode) && failure.get('attemptsLeft') === 0)

      if (exhausted) resendAt.value = 0

      rememberWait(failure, resendAt)

      if (!failure.is(PhoneLoginFailure.Deactivated, PhoneLoginFailure.PhoneAmbiguous, PhoneLoginFailure.TestNumber)) forgetCode()
    }
    finally {
      pending.value = false
    }
  }

  async function resend() {
    if (resending.value || resendIn.value > 0 || !sentTo.value) return

    resending.value = true
    clearTimeout(clearTimer)

    try {
      await send(sentTo.value)

      return true
    }
    catch (error) {
      const failure = asFailure(error)

      codeFailure.value = failure
      rememberWait(failure, resendAt)

      return false
    }
    finally {
      resending.value = false
    }
  }

  function changePhone() {
    clearTimeout(clearTimer)
    codeFailure.value = null
    phoneFailure.value = null
    consentNeeded.value = false
    code.value = ''
    step.value = 'phone'
  }

  watch(code, (next, previous) => {
    if (!previous && next && codeFailure.value && !codeFailure.value.is(PhoneLoginFailure.ConsentRequired)) codeFailure.value = null
  })

  watch(phone, () => {
    phoneFailure.value = null
    retryAt.value = 0
  })

  watch(consent, (agreed) => {
    if (agreed && consentNeeded.value && step.value === 'code' && codeComplete.value) void verify()
  })

  async function saveAbout() {
    if (pending.value) return

    aboutError.value = ''

    if (!about.validate()) return

    const mail = askEmail.value ? about.values.email.trim() : ''

    pending.value = true

    try {
      const saved = await saveProfile({
        firstName: about.values.firstName.trim(),
        lastName: about.values.lastName.trim(),
        ...(mail ? { email: mail } : {}),
      })

      user.value = saved

      await proceed(saved)
    }
    catch (error) {
      const status = (error as { status?: number }).status

      if (status === 409 && mail) about.setError('email', 'auth.phoneLogin.errors.emailTaken')
      else if (status === 400 && mail) about.setError('email', 'validation.email')
      else aboutError.value = t('auth.phoneLogin.errors.saveFailed')
    }
    finally {
      pending.value = false
    }
  }

  return {
    step, stepIndex, phone, consent, code, codeLength, sentLabel, about, askEmail,
    pending, resending, resendIn, canSend, codeComplete, codeInvalid, consentNeeded, smsDown,
    phoneFieldError, phoneMessage, codeMessage, aboutError,
    requestCode, verify, resend, changePhone, saveAbout,
  }
}
