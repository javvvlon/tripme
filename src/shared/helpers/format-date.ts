/**
 * Uzbek month and weekday names from the glossary (TRIPME-KNB-GLS-001, tables 1 and 2).
 * Browsers name Uzbek weekdays differently («Dush», «Sesh») and print M01–M12 when they
 * have no Uzbek data, so Uzbek dates always take their words from here.
 */
const UZ_MONTHS = {
  long: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  short: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
}

const UZ_WEEKDAYS = {
  long: ['dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba', 'yakshanba'],
  short: ['du', 'se', 'ch', 'pa', 'ju', 'sh', 'ya'],
}

const EN_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export interface IDateFormatter {
  format: (at: Date) => string
  formatRange: (from: Date, to: Date) => string
}

const isUzbek = (locale: string): boolean => locale === 'uz' || locale.startsWith('uz-')

const matchCase = (word: string, sample: string): string =>
  sample && sample[0] !== sample[0]!.toLowerCase() ? word[0]!.toUpperCase() + word.slice(1) : word

/**
 * Intl.DateTimeFormat with the glossary's Uzbek words; other locales pass straight through.
 *
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const dateFormatter = (locale: string, options: Intl.DateTimeFormatOptions): IDateFormatter => {
  const intl = new Intl.DateTimeFormat(locale, options)

  if (!isUzbek(locale)) return { format: at => intl.format(at), formatRange: (from, to) => intl.formatRange(from, to) }

  const monthOf = new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: options.timeZone })
  const weekdayOf = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: options.timeZone })
  const month = options.month === 'long' || options.month === 'short' ? UZ_MONTHS[options.month] : null
  const weekday = options.weekday === 'long' || options.weekday === 'short' ? UZ_WEEKDAYS[options.weekday] : null

  const word = (part: Intl.DateTimeFormatPart, at: Date): string => {
    if (part.type === 'month' && month) return matchCase(month[Number(monthOf.format(at)) - 1] ?? part.value, part.value)
    if (part.type === 'weekday' && weekday) return matchCase(weekday[EN_WEEKDAYS.indexOf(weekdayOf.format(at))] ?? part.value, part.value)

    return part.value
  }

  return {
    format: at => intl.formatToParts(at).map(part => word(part, at)).join(''),
    formatRange: (from, to) => intl.formatRangeToParts(from, to)
      .map(part => word(part, part.source === 'endRange' ? to : from))
      .join(''),
  }
}

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const formatDate = (
  value: string | number | Date | null | undefined,
  locale: string,
  options: Intl.DateTimeFormatOptions,
  fallback = '—',
): string => {
  if (value === null || value === undefined || value === '') return fallback

  const at = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(at.getTime())) return fallback

  return dateFormatter(locale, options).format(at)
}
