import type { IResource } from '../../../shared/contracts/data'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const resource: IResource = {
  name: 'Messages',
  prefix: '',
  resources: {
    mine: { url: 'account/messages', method: 'GET' },
    mineUnread: { url: 'account/messages/unread', method: 'GET' },
    sendMine: { url: 'account/messages', method: 'POST' },
    inbox: { url: 'cms/messages', method: 'GET', params: ['q'] },
    inboxUnread: { url: 'cms/messages/unread', method: 'GET' },
    clientThread: { url: 'cms/clients/:id/messages', method: 'GET' },
    clientUnread: { url: 'cms/clients/:id/messages/unread', method: 'GET' },
    sendToClient: { url: 'cms/clients/:id/messages', method: 'POST' },
    sendQuote: { url: 'cms/clients/:id/messages/quote', method: 'POST' },
    answerVariant: { url: 'account/messages/:id/variants/:n', method: 'POST' },
    streamTicket: { url: 'messages/stream-ticket', method: 'POST' },
    webPushKey: { url: 'push/web/key', method: 'GET' },
    webPushSubscribe: { url: 'push/web/subscriptions', method: 'POST' },
    webPushUnsubscribe: { url: 'push/web/subscriptions/remove', method: 'POST' },
  },
}
