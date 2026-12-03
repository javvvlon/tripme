import type { IResource } from '../../../shared/contracts/data'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const resource: IResource = {
  name: 'Auth',
  prefix: 'users',
  resources: {
    login: { url: 'auth/login/', method: 'POST', skipAuthRefresh: true },
    refresh: { url: 'auth/login/refresh/', method: 'POST', skipAuthRefresh: true },
    logout: { url: 'auth/logout/', method: 'POST', skipAuthRefresh: true },
    sendVerification: { url: 'auth/send-verification-message/', method: 'POST' },
    verify: { url: 'auth/verify/', method: 'POST' },
    me: { url: 'profile/', method: 'GET' },
    capabilities: { url: 'auth/capabilities', method: 'GET', skipAuthRefresh: true },
    forgotPassword: { url: 'auth/password/forgot', method: 'POST', skipAuthRefresh: true },
    resetPassword: { url: 'auth/password/reset', method: 'POST', skipAuthRefresh: true },
    phoneSendCode: { url: 'auth/phone/send-code', method: 'POST', skipAuthRefresh: true },
    phoneVerify: { url: 'auth/phone/verify', method: 'POST', skipAuthRefresh: true },
    saveProfile: { url: 'profile/', method: 'PATCH' },
  },
}
