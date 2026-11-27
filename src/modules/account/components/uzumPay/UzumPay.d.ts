/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
import type { ICustomerBalanceDue } from '~/modules/account/contracts/account'

export interface IUzumPayProps {
  orderId: string
  version?: number
  due?: ICustomerBalanceDue | null
}

export interface IUzumPayEmits {
  paid: [amountUzs: number]
}
