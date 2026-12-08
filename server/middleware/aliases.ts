import { contactRedirect } from '../../src/shared/config/contact-aliases'
import { legalRedirect } from '../../src/shared/config/legal-aliases'
import { LOCALE_COOKIE } from '../../src/shared/components/langSwitcher/LangSwitcher.config'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export default defineEventHandler((event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return

  const [path = '/', query] = event.path.split('?')
  const preferred = getCookie(event, LOCALE_COOKIE)
  const target = contactRedirect(path, preferred) ?? legalRedirect(path, preferred)

  if (target) return sendRedirect(event, query ? `${target}?${query}` : target, 301)
})
