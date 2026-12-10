<template>
    <div class="tm-payment-history" :class="{ 'is-open': open }">
        <button type="button" class="tm-payment-history__head" :aria-expanded="open" :aria-controls="`${id}-list`" @click="open = !open">
            <span class="tm-payment-history__dot" aria-hidden="true" />
            <span class="tm-payment-history__title">{{ t('account.order.payments.title') }}</span>
            <span class="tm-payment-history__summary">{{ t('account.order.payments.summary', { received: sum(receivedUzs), total: sum(totalUzs) }) }}</span>
            <Icon name="chevron" :size="16" class="tm-payment-history__chevron" />
        </button>

        <ul v-show="open" :id="`${id}-list`" class="tm-payment-history__list">
            <li v-for="item in rows" :key="item.uuid" class="tm-payment-history__item" :class="[`is-${item.kind}`, { 'is-cancelled': item.cancelled }]">
                <div class="tm-payment-history__text">
                    <span class="tm-payment-history__name">
                        {{ t(`account.order.payments.kinds.${item.kind}`) }}
                        <span v-if="item.cancelled" class="tm-payment-history__tag">{{ t('account.order.payments.cancelled') }}</span>
                        <span v-else-if="item.refundTag" class="tm-payment-history__tag">{{ item.refundTag }}</span>
                    </span>
                    <span class="tm-payment-history__meta">{{ item.meta }}</span>
                    <a v-if="item.receipt && !item.cancelled" :href="item.receipt.url" target="_blank" rel="noopener noreferrer" class="tm-payment-history__receipt">
                        <Icon name="doc" :size="14" />
                        {{ t('account.order.payments.receipt') }}
                    </a>
                </div>
                <span class="tm-payment-history__amount">{{ item.amount }}</span>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import Icon from '~/shared/components/icon/Icon.vue'
import { formatNumber } from '~/shared/utils/format'
import { useOrderWords } from '~/modules/account/hooks/use-order-words'
import type { IPaymentHistoryProps } from './PaymentHistory.d'

const props = defineProps<IPaymentHistoryProps>()

const { t, te, locale } = useI18n()
const { day, moment } = useOrderWords()
const id = useId()

const open = ref(true)

const sum = (value: number) => `${formatNumber(Math.round(value), locale.value, { maximumFractionDigits: 0 })} ${t('cms.finance.sum')}`

const methodOf = (method: string) => (te(`account.order.payments.methods.${method}`) ? t(`account.order.payments.methods.${method}`) : '')

const refundedByReference = computed(() => {
    const refunded = new Map<string, number>()

    for (const item of props.payments) {
        if (item.kind === 'refund' && item.reference) refunded.set(item.reference, (refunded.get(item.reference) ?? 0) + item.amount_uzs)
    }

    return refunded
})

const refundTagOf = (reference: string | null, amount: number): string => {
    const refunded = reference ? refundedByReference.value.get(reference) ?? 0 : 0

    if (!refunded) return ''

    return refunded >= amount ? t('account.order.payments.refunded') : t('account.order.payments.refundedPart', { amount: sum(refunded) })
}

const rows = computed(() => props.payments.map(item => ({
    ...item,
    refundTag: item.kind === 'payment' ? refundTagOf(item.reference, item.amount_uzs) : '',
    meta: [
        methodOf(item.method),
        item.reference ? moment(item.at) : day(item.paid_at),
        item.reference,
    ].filter(Boolean).join(' · '),
    amount: `${item.signed_uzs < 0 ? '−' : '+'} ${sum(Math.abs(item.signed_uzs))}`,
})))
</script>

<style lang="scss">
@use './_payment-history.scss';
</style>
