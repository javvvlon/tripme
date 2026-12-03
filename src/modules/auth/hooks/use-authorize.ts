import type { IAuthTokens } from '~/modules/auth/contracts/auth'
import type { User } from '~/modules/auth/models/User'
import { useAuthStorage } from '~/modules/auth/storage/auth-storage'
import { useAuthSession } from './use-auth-session'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useAuthDestination = () => {
  const localePath = useLocalePath()
  const route = useRoute()

  return (user: User | null) => {
    const fallback = user?.homePath() ?? '/'

    const requested = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    const target = requested.startsWith('/') && !requested.startsWith('//') ? requested : fallback

    return navigateTo(localePath(target))
  }
}

export const useAuthorize = () => {
  const storage = useAuthStorage()
  const { restore } = useAuthSession()
  const proceed = useAuthDestination()

  return async (tokens: IAuthTokens) => {
    storage.setTokens(tokens)

    return proceed(await restore(true))
  }
}
