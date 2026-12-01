import type { IModuleRoute } from '../../../shared/bootstrap/contracts'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const routes: IModuleRoute[] = [
  {
    name: 'cms-paynet',
    path: '/app/payments/paynet',
    file: 'modules/finance/views/paynet/Paynet.vue',
    layout: 'cms',
    ssr: false,
    meta: { middleware: 'auth' },
  },
]
