import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useAuth = () => {
  const { sms, phoneLogin, emailLogin, ready } = useCapabilities()
  const { user } = useAuthSession()
  const route = useRoute()

  const byEmail = ref(false)

  const signup = computed(() => route.meta.signup === true)

  const byPhone = computed(() => phoneLogin.value && (!emailLogin.value || !byEmail.value))

  const closed = computed(() => !emailLogin.value && !phoneLogin.value)

  const signedIn = computed(() => user.value !== null)

  const canSwitch = computed(() => !signedIn.value && phoneLogin.value && emailLogin.value)

  const showEmail = () => { byEmail.value = true }
  const showPhone = () => { byEmail.value = false }

  return { sms, phoneLogin, emailLogin, ready, signup, byPhone, closed, canSwitch, showEmail, showPhone }
}
