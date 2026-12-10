<template>
    <section v-if="offer && !offer.added" class="tm-gift-offer">
        <span class="tm-gift-offer__icon" aria-hidden="true">
            <Icon name="gift" :size="18" />
        </span>

        <div class="tm-gift-offer__main">
            <p class="tm-gift-offer__title">{{ t('cms.orders.gift.title') }}</p>
            <p class="tm-gift-offer__text">{{ t(`cms.orders.gift.tiers.${offer.tier}.contents`) }}</p>
            <p class="tm-gift-offer__meta">{{ t('cms.orders.gift.byTotal', { total }) }}</p>
        </div>

        <Button type="button" size="sm" variant="secondary" icon="plus" :disabled="busy" @click="start">
            {{ t('cms.orders.gift.add') }}
        </Button>

        <Modal
            v-model="open"
            :title="t('cms.orders.gift.add')"
            :description="t('cms.orders.gift.modalText')"
            :confirm-label="t('cms.orders.gift.addConfirm')"
            :busy="busy"
            size="md"
            @confirm="confirm"
        >
            <div class="tm-gift-offer__tiers" role="radiogroup" :aria-label="t('cms.orders.gift.title')">
                <button
                    v-for="option in tiers" :key="option.value"
                    type="button" role="radio"
                    class="tm-gift-offer__tier"
                    :class="{ 'is-active': tier === option.value }"
                    :aria-checked="tier === option.value"
                    @click="tier = option.value"
                >
                    <span class="tm-gift-offer__tier-head">
                        <span class="tm-gift-offer__tier-range">{{ option.range }}</span>
                        <span v-if="option.suggested" class="tm-gift-offer__tier-tag">{{ t('cms.orders.gift.suggested') }}</span>
                    </span>
                    <span class="tm-gift-offer__tier-text">{{ option.contents }}</span>
                </button>
            </div>
        </Modal>
    </section>
</template>

<script setup lang="ts">
import Icon from '~/shared/components/icon/Icon.vue'
import Button from '~/shared/components/button/Button.vue'
import Modal from '~/shared/components/modal/Modal.vue'
import { useGiftOffer } from './GiftOffer.hooks'
import type { IGiftOfferEmits, IGiftOfferProps } from './GiftOffer.d'

const props = defineProps<IGiftOfferProps>()
const emit = defineEmits<IGiftOfferEmits>()

const { t } = useI18n()

const { offer, open, tier, tiers, total, start, confirm } = useGiftOffer(props, emit)
</script>

<style lang="scss">
@use './_gift-offer.scss';
</style>
