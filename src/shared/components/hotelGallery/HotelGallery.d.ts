/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IHotelGalleryPhoto {
  url: string
  caption?: string
}

export interface IHotelGalleryProps {
  photos: IHotelGalleryPhoto[]
  name: string
  compact?: boolean
}
