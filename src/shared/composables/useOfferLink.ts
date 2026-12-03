import type { Tour } from '~/search_engine/models/Tour'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IOfferLinkRoute {
  from: string
  to: string
  toLabel?: string
  kidAges?: number[]
  mode?: string
  campaign?: string
}

export const useOfferLink = () => {
  const localePath = useLocalePath()

  return (tour: Tour, route: IOfferLinkRoute): string => {
    const query: Record<string, string> = { from: route.from, to: route.to, adults: String(tour.get('adults')) }
    const ages = (route.kidAges ?? []).slice(0, tour.get('children'))
    const seen = tour.get('uzs')?.amount
    const hotel = tour.get('hotelKey')

    if (route.mode && route.mode !== 'tours') query.mode = route.mode
    if (ages.length) query.kids = ages.join(',')
    if (hotel) query.hotel = hotel
    if (seen) query.seen = String(Math.round(seen))
    if (route.toLabel) query.place = route.toLabel
    if (route.campaign) query.campaign = route.campaign

    return localePath({ path: `/tour/${encodeURIComponent(tour.get('id'))}`, query })
  }
}
