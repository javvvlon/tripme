import type { ITraveller } from '~/modules/account/contracts/account'

/**
 * @author Javlon Khalimjonov
 */
export interface IOrderSigningProps {
  orderId: string
  saved: ITraveller[]
  busy?: boolean
}
