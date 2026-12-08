import { LOCALES } from './locales'
import type { TLocale } from './locales'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const LEGAL_DOCS = ['offer', 'privacy', 'terms'] as const

/** The old hyphenated pages (/legal-offer…) move for good to /legal/offer… (FSD-00.08, scenario 4). */
const OLD = new RegExp(`^(?:/(${LOCALES.join('|')}))?/legal-(${LEGAL_DOCS.join('|')})/?$`, 'i')

const isLocale = (value: string | undefined): value is TLocale =>
  LOCALES.includes(value as TLocale)

export function legalRedirect(path: string, preferred?: string): string | null {
  const match = OLD.exec(path)

  if (!match) return null

  const [, prefix, doc = ''] = match
  const locale = prefix?.toLowerCase() ?? (isLocale(preferred) ? preferred : LOCALES[0])

  return `/${locale}/legal/${doc.toLowerCase()}`
}
