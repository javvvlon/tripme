import { useAccountRepository } from '~/modules/account/repositories'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { usePhoneFailureText } from '~/modules/auth/hooks/use-phone-failure'
import { PhoneLoginError } from '~/modules/auth/models/PhoneLoginError'
import { PhoneLoginFailure } from '~/modules/auth/contracts/auth'
import { isCompletePhone, isInternationalPhone, phoneLabel } from '~/shared/helpers/phone'
import type { PhoneSettingsMode, PhoneSettingsStep } from './PhoneSettings.d'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const SECOND = 1000

const DEFAULT_CODE_LENGTH = 6

const NEEDS_NEW_CODE = [PhoneLoginFailure.CodeExpired, PhoneLoginFailure.TooManyAttempts]

const asFailure = (error: unknown): PhoneLoginError =>
  error instanceof PhoneLoginError ? error : PhoneLoginError.fromRaw({ status: 0 })

export const usePhoneSettings = () => {
  const { t, locale } = useI18n()
  const { saved } = useToast()
  const { user } = useAuthSession()
  const { phoneLogin } = useCapabilities()
  const { sendPhoneCode, verifyPhone, updatePhone } = useAccountRepository()
  const describe = usePhoneFailureText()

  const open = ref(false)
  const mode = ref<PhoneSettingsMode>('change')
  const step = ref<PhoneSettingsStep>('number')
  const draft = ref('')
  const code = ref('')
  const codeLength = ref(DEFAULT_CODE_LENGTH)
  const busy = ref(false)
  const failure = shallowRef<PhoneLoginError | null>(null)
  const resendAt = ref(0)
  const retryAt = ref(0)
  const now = ref(Date.now())

  let ticker: ReturnType<typeof setInterval> | undefined

  onMounted(() => {
    ticker = setInterval(() => { now.value = Date.now() }, SECOND / 2)
  })

  onBeforeUnmount(() => clearInterval(ticker))

  const secondsUntil = (at: number) => Math.max(0, Math.ceil((at - now.value) / SECOND))

  const current = computed(() => user.value?.get('phoneNumber') ?? '')
  const currentLabel = computed(() => phoneLabel(current.value))
  const verified = computed(() => Boolean(user.value?.get('phoneVerified')) && Boolean(current.value))
  const canConfirm = computed(() => Boolean(current.value) && !verified.value && phoneLogin.value)
  const target = computed(() => (mode.value === 'change' ? draft.value : ''))
  const targetLabel = computed(() => (mode.value === 'change' ? phoneLabel(draft.value) : currentLabel.value))
  const foreign = computed(() => mode.value === 'change' && isInternationalPhone(draft.value))
  const resendIn = computed(() => secondsUntil(resendAt.value))
  const retryIn = computed(() => secondsUntil(retryAt.value))

  const title = computed(() => t(mode.value === 'change' ? 'account.phone.changeTitle' : 'account.phone.title'))

  const description = computed(() => {
    if (step.value === 'code') return t('account.phone.sent', { phone: targetLabel.value })

    return mode.value === 'change' ? t('account.phone.changeLead') : t('account.phone.confirmLead', { phone: currentLabel.value })
  })

  const fieldError = computed(() => {
    if (foreign.value || failure.value?.is(PhoneLoginFailure.PhoneNotUz)) return t('auth.phoneLogin.errors.phoneNotUz')
    if (failure.value?.is(PhoneLoginFailure.InvalidPhone)) return t('auth.phoneLogin.errors.invalidPhone')

    return ''
  })

  const error = computed(() => {
    const value = failure.value

    if (!value || value.is(PhoneLoginFailure.PhoneNotUz, PhoneLoginFailure.InvalidPhone)) return ''

    const wait = step.value === 'code' ? resendIn.value : retryIn.value

    if (value.is(PhoneLoginFailure.TooManyRequests) && value.get('retryAfter') && wait === 0) return ''

    return describe(value, t('account.phone.errors.failed'), wait)
  })

  const ready = computed(() => {
    if (busy.value) return false
    if (step.value === 'code') return code.value.length === codeLength.value
    if (mode.value === 'confirm') return retryIn.value === 0

    return isCompletePhone(draft.value) && !foreign.value && retryIn.value === 0
  })

  const confirmLabel = computed(() => t(step.value === 'code' || !phoneLogin.value ? 'account.phone.confirm' : 'account.phone.sendCode'))

  function reset(next: PhoneSettingsMode) {
    mode.value = next
    step.value = 'number'
    draft.value = ''
    code.value = ''
    failure.value = null
    retryAt.value = 0
    open.value = true
  }

  const startChange = () => reset('change')
  const startConfirm = () => reset('confirm')

  function remember(value: PhoneLoginError, into: Ref<number>) {
    const wait = value.get('retryAfter')

    if (value.is(PhoneLoginFailure.TooManyRequests) && wait) {
      into.value = Date.now() + wait * SECOND
      now.value = Date.now()
    }
  }

  async function finish(next: Awaited<ReturnType<typeof verifyPhone>>) {
    user.value = next
    open.value = false
    saved(t(mode.value === 'change' ? 'account.phone.changed' : 'account.phone.done'))
  }

  async function send() {
    busy.value = true
    failure.value = null

    try {
      if (!phoneLogin.value) {
        await finish(await updatePhone(draft.value))

        return
      }

      const sent = await sendPhoneCode(target.value || null, locale.value)

      codeLength.value = sent.length
      resendAt.value = Date.now() + sent.resendIn * SECOND
      now.value = Date.now()
      code.value = ''
      step.value = 'code'
    }
    catch (e) {
      const value = asFailure(e)

      failure.value = value
      remember(value, step.value === 'code' ? resendAt : retryAt)
    }
    finally {
      busy.value = false
    }
  }

  async function verify() {
    busy.value = true
    failure.value = null

    try {
      await finish(await verifyPhone(code.value, target.value || null))
    }
    catch (e) {
      const value = asFailure(e)

      failure.value = value
      code.value = ''

      if (value.is(...NEEDS_NEW_CODE) || (value.is(PhoneLoginFailure.InvalidCode) && value.get('attemptsLeft') === 0)) resendAt.value = 0

      remember(value, resendAt)
    }
    finally {
      busy.value = false
    }
  }

  function confirm() {
    if (!ready.value) return

    if (step.value === 'code') void verify()
    else void send()
  }

  async function resend() {
    if (busy.value || resendIn.value > 0) return

    await send()
  }

  function back() {
    step.value = 'number'
    code.value = ''
    failure.value = null
  }

  watch(draft, () => {
    if (step.value === 'number') {
      failure.value = null
      retryAt.value = 0
    }
  })

  watch(code, (next, previous) => {
    if (!previous && next) failure.value = null
  })

  return {
    open, mode, step, draft, code, codeLength, busy, resendIn,
    current, currentLabel, verified, canConfirm, title, description, fieldError, error, ready, confirmLabel,
    startChange, startConfirm, confirm, resend, back,
  }
}
