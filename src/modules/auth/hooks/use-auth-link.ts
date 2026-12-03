import type { MaybeRefOrGetter } from 'vue'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useAuthLink = (path: string, query: MaybeRefOrGetter<Record<string, string>> = {}) => {
  const localePath = useLocalePath()
  const route = useRoute()

  return computed(() => localePath({
    path,
    query: {
      ...toValue(query),
      ...(typeof route.query.redirect === 'string' ? { redirect: route.query.redirect } : {}),
    },
  }))
}
