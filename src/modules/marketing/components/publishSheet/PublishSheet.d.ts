import type { AdFormat, IPublishPlan } from '../../contracts/marketing'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IPublishSheetProps {
  title: string
  channel: string
  connected: boolean
  videoReady: boolean
  videoLabel: string
  link: string
  history: string[]
  formats: Array<{ value: AdFormat, label: string }>
  busy: boolean
}

export interface IPublishSheetEmits {
  confirm: [plan: IPublishPlan]
  copy: [value: string]
}
