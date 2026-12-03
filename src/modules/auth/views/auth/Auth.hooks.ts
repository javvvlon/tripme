import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { useAuthLink } from '~/modules/auth/hooks/use-auth-link'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useAuth = () => {
  const { sms, phoneLogin, emailLogin, ready } = useCapabilities()
  const { user } = useAuthSession()

  const byEmail = ref(false)

  const byPhone = computed(() => phoneLogin.value && (!emailLogin.value || !byEmail.value))

  const closed = computed(() => !emailLogin.value && !phoneLogin.value)

  const staffLink = useAuthLink('/auth/staff')

  const signedIn = computed(() => user.value !== null)

  const showEmail = () => { byEmail.value = true }
  const showPhone = () => { byEmail.value = false }

  return { sms, phoneLogin, emailLogin, ready, byPhone, closed, staffLink, signedIn, showEmail, showPhone }
}
