import { useCapabilities } from './use-capabilities'
import { useAuthLink } from './use-auth-link'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useEmailLoginGate = () => {
  const { emailLogin, ready } = useCapabilities()
  const phoneLink = useAuthLink('/auth')

  const open = computed(() => ready.value && emailLogin.value)

  watch([ready, emailLogin], ([known, allowed]) => {
    if (known && !allowed) void navigateTo(phoneLink.value, { replace: true })
  }, { immediate: true })

  return { open }
}
