import { useLeadsRepository } from '~/modules/leads/repositories'
import { GIFT_TIERS } from '~/modules/leads/contracts/leads'
import type { GiftTier, IGiftOffer } from '~/modules/leads/contracts/leads'
import type { IGiftOfferProps } from './GiftOffer.d'

type Emit = (event: 'add', tier: GiftTier) => void

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useGiftOffer = (props: IGiftOfferProps, emit: Emit) => {
  const { t, locale } = useI18n()
  const { giftOffer } = useLeadsRepository()

  const offer = ref<IGiftOffer | null>(null)
  const open = ref(false)
  const tier = ref<GiftTier>('basic')

  async function load() {
    try {
      offer.value = await giftOffer(props.orderId)
    }
    catch {
      offer.value = null
    }
  }

  onMounted(load)
  watch(() => [props.orderId, props.version], load)

  const total = computed(() => offer.value
    ? `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(offer.value.total_uzs)} ${t('cms.finance.sum')}`
    : '')

  const tiers = computed(() => GIFT_TIERS.map(value => ({
    value,
    range: t(`cms.orders.gift.tiers.${value}.range`),
    contents: t(`cms.orders.gift.tiers.${value}.contents`),
    suggested: value === offer.value?.tier,
  })))

  function start() {
    tier.value = offer.value?.tier ?? 'basic'
    open.value = true
  }

  const confirm = () => emit('add', tier.value)

  return { offer, open, tier, tiers, total, start, confirm }
}
