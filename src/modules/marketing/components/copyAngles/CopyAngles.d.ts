import type { IAdCopy } from '../../contracts/marketing'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface ICopyAnglesProps {
  variants: IAdCopy[]
  current?: IAdCopy
  busy: boolean
  generation: number
  picking?: number | null
}

export interface ICopyAnglesEmits {
  pick: [index: number]
}
