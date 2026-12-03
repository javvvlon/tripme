import { useAuthRepository } from '~/modules/auth/repositories/auth.repository'
import { useAuthorize } from '~/modules/auth/hooks/use-authorize'
import { ACCOUNT_DEACTIVATED, LOGIN_LOCKED } from '~/modules/auth/views/auth/Auth.config'
import { PhoneLoginFailure } from '~/modules/auth/contracts/auth'
import { useEmailLoginForm } from './EmailLogin.form'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useEmailLogin = () => {
  const { t } = useI18n()
  const { login } = useAuthRepository()
  const authorize = useAuthorize()
  const form = useEmailLoginForm()

  const pending = ref(false)
  const error = ref('')

  let attempt = 0

  async function submit() {
    if (pending.value) return

    error.value = ''

    if (!form.validate()) return

    const current = ++attempt

    pending.value = true

    try {
      await authorize(await login({ ...form.values }))
    }
    catch (e) {
      if (current !== attempt) return

      const response = e as { status?: number, data?: { code?: string, retry_after?: number } }

      if (response.data?.code === ACCOUNT_DEACTIVATED) error.value = t('auth.errors.deactivated')
      else if (response.data?.code === LOGIN_LOCKED) error.value = t('auth.errors.locked', { n: Math.max(1, Math.ceil((response.data.retry_after ?? 900) / 60)) })
      else if (response.data?.code === PhoneLoginFailure.EmailLoginDisabled) error.value = t('auth.phoneLogin.errors.emailLoginDisabled')
      else if (response.status === 401 || response.status === 400) error.value = t('auth.errors.invalidCredentials')
      else error.value = t('auth.errors.failed')
    }
    finally {
      if (current === attempt) pending.value = false
    }
  }

  return { form, pending, error, submit }
}
