/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export type HotelAmenityValue = true | number | string

export interface IHotelAboutView {
  short: string
  about: string
  amenities: Record<string, HotelAmenityValue>
  topAmenities: string[]
  suitsFor: string[]
  beachLine: string
  beachType: string
  beachM: number | null
  airport: string
  airportKm: number | null
  transferMin: number | null
  checkIn: string
  checkOut: string
  openedYear: number | null
  renovatedYear: number | null
}

export interface IHotelAboutProps {
  hotel: IHotelAboutView
  compact?: boolean
}
