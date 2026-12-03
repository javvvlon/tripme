import type { IModuleRoute } from '../../shared/bootstrap/contracts'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const routes: IModuleRoute[] = [
  {
    name: 'landing-home',
    path: '/',
    file: 'landing/views/home/Home.vue',
    swr: 60,
    meta: { header: 'over', heroSearch: true },
  },
  {
    name: 'landing-search',
    path: '/search',
    file: 'landing/views/search/Search.vue',
    meta: { header: 'solid', headerSearch: true },
  },
  {
    name: 'landing-route',
    path: '/tours/:route',
    file: 'landing/views/route/Route.vue',
    swr: 3600,
    meta: { header: 'solid' },
  },
  {
    name: 'landing-offer',
    path: '/tour/:offerId',
    file: 'landing/views/offer/Offer.vue',
    meta: { header: 'solid' },
  },
  {
    name: 'landing-legal',
    path: '/legal/:doc(offer|privacy|terms)',
    file: 'landing/views/legal/Legal.vue',
    meta: { header: 'solid' },
  },
  {
    name: 'landing-contact',
    path: '/contact',
    file: 'landing/views/contact/Contact.vue',
    meta: { header: 'solid' },
  },
]
