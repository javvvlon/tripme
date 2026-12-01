/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IPaynetPayProps {
  service: string
  number: number
  balanceUzs: number
  depositDueUzs: number
  receivedUzs: number
}

export interface IPaynetPayEmits {
  watch: []
  arrived: [amountUzs: number]
}
