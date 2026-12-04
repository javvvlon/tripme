import type { IStudioChannelItem, StudioChannel } from '../../contracts/marketing'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IStudioRailProps {
  items: IStudioChannelItem[]
  title: string
  note?: string
}

export interface IStudioRailEmits {
  'update:modelValue': [value: StudioChannel]
}
