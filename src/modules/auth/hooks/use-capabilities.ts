import { useAuthRepository } from '~/modules/auth/repositories'
import type { IAuthCapabilities } from '~/modules/auth/contracts/auth'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const CLOSED: IAuthCapabilities = { email: false, sms: false, phoneLogin: false, emailLogin: true }

const DEV_SMS_QUERY = 'sms'

export const useCapabilities = () => {
  const { capabilities } = useAuthRepository()
  const route = useRoute()

  const { data, status } = useAsyncData('auth:capabilities', () => capabilities().catch(() => ({ ...CLOSED })), {
    default: () => ({ ...CLOSED }),
    server: false,
  })

  const smsForcedOff = computed(() => import.meta.dev && route.query[DEV_SMS_QUERY] === 'off')

  const sms = computed(() => data.value.sms && !smsForcedOff.value)

  return {
    email: computed(() => data.value.email),
    sms,
    phoneLogin: computed(() => sms.value || (data.value.phoneLogin && !smsForcedOff.value)),
    emailLogin: computed(() => data.value.emailLogin),
    ready: computed(() => status.value === 'success' || status.value === 'error'),
  }
}
