/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
/** How close a departure is for the banner to say «Вылет через 2 дня». A plain fact, never a reason to call a tour «горящий» (STD-PLT-005 §4.3). */
export const SOON_DAYS = 5

export const LEAD_HOURS = 18



const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export const tashkentToday = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

export const daysUntil = (day: string, today: string): number =>
  Math.round((Date.parse(`${day.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)

export function isSoonDeparture(checkIn: string, stopped: boolean, today = tashkentToday(), days = SOON_DAYS): boolean {
  if (stopped || !ISO_DATE.test(checkIn.slice(0, 10))) return false

  const left = daysUntil(checkIn, today)

  return left >= 1 && left <= days
}

export function earliestDeparture(now = new Date()): string {
  const tomorrow = tashkentToday(new Date(now.getTime() + 24 * 60 * 60 * 1000))
  const lead = tashkentToday(new Date(now.getTime() + LEAD_HOURS * 60 * 60 * 1000))

  return lead > tomorrow ? lead : tomorrow
}
