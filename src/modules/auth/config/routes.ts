import type { IModuleRoute } from '../../../shared/bootstrap/contracts'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const routes: IModuleRoute[] = [
  {
    name: 'auth-login',
    path: '/auth',
    file: 'modules/auth/views/auth/Auth.vue',
    layout: 'blank',
    ssr: false,
    meta: { middleware: 'guest' },
  },
  {
    name: 'auth-staff',
    path: '/auth/staff',
    file: 'modules/auth/views/staff/Staff.vue',
    layout: 'blank',
    ssr: false,
    meta: { middleware: 'guest' },
  },
  {
    name: 'auth-reset',
    path: '/auth/reset',
    file: 'modules/auth/views/reset/Reset.vue',
    layout: 'blank',
    ssr: false,
    meta: { middleware: 'guest' },
  },
  {
    name: 'auth-register',
    path: '/register',
    file: 'modules/auth/views/auth/Auth.vue',
    layout: 'blank',
    ssr: false,
    meta: { middleware: 'guest', signup: true },
  },
]
