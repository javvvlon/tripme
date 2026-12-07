import type { IAmenityDef, ICountry, IImportChange, IImportRow, IImportTarget } from '../../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export type ImportStep = 'pick' | 'review' | 'done'

export interface IHotelImportOptions {
  amenities: IAmenityDef[]
  countries: ICountry[]
}

export interface IHotelImportProps {
  options: IHotelImportOptions
}

export interface IImportFile {
  id: number
  name: string
  count: number
  failed: boolean
  items: unknown[]
}

export interface IImportLine {
  key: string
  label: string
  from: string
  to: string
  title: string
  overwrite: boolean
  skipped: boolean
}

export interface IImportChip {
  key: string
  label: string
  overwrite: boolean
  skipped: boolean
}

export interface IImportView {
  row: IImportRow
  changes: IImportChange[]
  fills: number
  overwrites: number
  similar: boolean
  target: IImportTarget | null
  lines: IImportLine[]
  chips: IImportChip[]
}
