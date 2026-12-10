import type { GiftTier } from '~/modules/leads/contracts/leads'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IGiftOfferProps {
  orderId: string
  version?: number
  busy?: boolean
}

export interface IGiftOfferEmits {
  add: [tier: GiftTier]
}
