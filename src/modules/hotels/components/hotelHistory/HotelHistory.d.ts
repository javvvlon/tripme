import type { ICountry } from '../../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IHotelHistoryProps {
  hotelId: string
  version: number
  countries: ICountry[]
}

export interface IHistoryLine {
  field: string
  text: string
}
