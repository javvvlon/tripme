import type { ICustomerOperation } from '~/modules/account/contracts/account'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IPaymentHistoryProps {
  payments: ICustomerOperation[]
  totalUzs: number
  receivedUzs: number
}
