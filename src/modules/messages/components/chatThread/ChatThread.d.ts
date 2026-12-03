import type { IMessage, IRejectedMessage, MessageAuthor, VariantDecision } from '~/modules/messages/contracts/messages'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IChatThreadProps {
  messages: IMessage[]
  me: MessageAuthor
  busy?: boolean
  loading?: boolean
  placeholder?: string
  emptyText?: string
  answering?: string
  rejected?: IRejectedMessage | null
}

export interface IChatThreadEmits {
  send: [body: string]
  answer: [id: string, n: number, decision: VariantDecision]
}
