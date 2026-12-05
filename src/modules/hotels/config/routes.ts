import type { IModuleRoute } from '../../../shared/bootstrap/contracts'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const routes: IModuleRoute[] = [
  {
    name: 'cms-hotels',
    path: '/app/hotels',
    file: 'modules/hotels/views/hotels/Hotels.vue',
    layout: 'cms',
    ssr: false,
    meta: { middleware: 'auth' },
  },
  {
    name: 'cms-hotels-matching',
    path: '/app/hotels/matching',
    file: 'modules/hotels/views/matching/Matching.vue',
    layout: 'cms',
    ssr: false,
    meta: { middleware: 'auth', wide: true },
  },
  {
    name: 'cms-hotel',
    path: '/app/hotels/:id([0-9a-f-]{36})',
    file: 'modules/hotels/views/hotel/Hotel.vue',
    layout: 'cms',
    ssr: false,
    meta: { middleware: 'auth', wide: true },
  },
]
