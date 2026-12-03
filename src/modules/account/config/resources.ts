import type { IResource } from '../../../shared/contracts/data'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const resource: IResource = {
  name: 'Account',
  prefix: '',
  resources: {
    orders: { url: 'account/orders', method: 'GET' },
    order: { url: 'account/orders/:id', method: 'GET' },
    updateProfile: { url: 'users/profile', method: 'PATCH' },
    changePassword: { url: 'users/profile/password', method: 'POST' },
    requests: { url: 'account/requests', method: 'GET' },
    esim: { url: 'account/esim', method: 'GET' },
    travellers: { url: 'account/travellers', method: 'GET' },
    addTraveller: { url: 'account/travellers', method: 'POST' },
    updateTraveller: { url: 'account/travellers/:id', method: 'PATCH' },
    removeTraveller: { url: 'account/travellers/:id', method: 'DELETE' },
    sendPhoneCode: { url: 'users/profile/phone/send-code', method: 'POST' },
    verifyPhone: { url: 'users/profile/phone/verify', method: 'POST' },
    deleteAccount: { url: 'users/profile', method: 'DELETE' },
    sendDeletionCode: { url: 'users/profile/delete/send-code', method: 'POST' },
    uploadDocument: { url: 'account/orders/:id/documents', method: 'POST' },
    removeDocument: { url: 'account/documents/:id', method: 'DELETE' },
    documentUrl: { url: 'account/documents/:id/url', method: 'GET' },
    uzumOffer: { url: 'account/orders/:id/uzum', method: 'GET' },
    uzumStart: { url: 'account/orders/:id/uzum', method: 'POST' },
    uzumCheck: { url: 'account/orders/:id/uzum/:number', method: 'GET' },
    signing: { url: 'account/orders/:id/signing', method: 'GET', params: ['locale'] },
    signingCode: { url: 'account/orders/:id/signing/code', method: 'POST' },
    sign: { url: 'account/orders/:id/signing', method: 'POST' },
  },
}
