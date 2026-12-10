import type { IResource } from '../../../shared/contracts/data'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const resource: IResource = {
  name: 'Finance',
  prefix: '',
  resources: {
    overview: { url: 'cms/orders/:id/finance', method: 'GET' },
    recordPayment: { url: 'cms/orders/:id/payments', method: 'POST' },
    reversePayment: { url: 'cms/payments/:id/reverse', method: 'POST' },
    setFiscal: { url: 'cms/payments/:id/fiscal', method: 'PUT' },
    receiptUrl: { url: 'cms/documents/:id/url', method: 'GET' },
    setDeposit: { url: 'cms/orders/:id/deposit', method: 'PATCH' },
    setBalanceDue: { url: 'cms/orders/:id/balance-due', method: 'PATCH' },
    refundUzum: { url: 'cms/uzum/payments/:id/refund', method: 'POST' },
    uzumRefundable: { url: 'cms/uzum/payments/:id', method: 'GET' },
  },
}
