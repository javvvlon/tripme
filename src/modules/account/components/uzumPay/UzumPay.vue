<template>
    <section v-if="visible" class="tm-my-order__card tm-uzum-pay" :aria-labelledby="`${id}-title`">
        <h2 :id="`${id}-title`" class="tm-my-order__card-title">{{ t('account.order.uzum.title') }}</h2>
        <p class="tm-uzum-pay__lead">{{ t('account.order.uzum.lead') }}</p>

        <p v-if="result === 'paid'" class="tm-uzum-pay__notice is-ok" role="status">
            <span class="tm-uzum-pay__mark" aria-hidden="true"><Icon name="check" :size="13" :stroke="3" /></span>
            <span>{{ t('account.order.uzum.paid', { amount: sum(resultAmount) }) }}</span>
        </p>
        <p v-else-if="result === 'checking'" class="tm-uzum-pay__notice" role="status">
            <span class="tm-uzum-pay__mark" aria-hidden="true"><Spinner :size="18" /></span>
            <span>{{ t('account.order.uzum.checking') }}</span>
        </p>
        <p v-else-if="result === 'failed'" class="tm-uzum-pay__notice is-bad" role="status">
            <span class="tm-uzum-pay__mark" aria-hidden="true"><Icon name="close" :size="12" :stroke="3" /></span>
            <span>{{ t('account.order.uzum.failed') }}</span>
        </p>
        <p v-else-if="result === 'pending'" class="tm-uzum-pay__notice" role="status">
            <span class="tm-uzum-pay__mark" aria-hidden="true"><Icon name="clock" :size="20" :stroke="2" /></span>
            <span>{{ t('account.order.uzum.pending') }}</span>
        </p>

        <template v-if="offer?.available && options.length">
            <p v-if="due?.overdue" class="tm-uzum-pay__notice is-bad">
                <span class="tm-uzum-pay__mark" aria-hidden="true"><Icon name="clock" :size="16" :stroke="2.2" /></span>
                <span>{{ t('account.order.uzum.dueLate', { date: dueLabel }) }} <NuxtLink :to="localePath('/legal/offer')" target="_blank" class="tm-uzum-pay__terms">{{ t('account.order.uzum.terms') }}</NuxtLink></span>
            </p>
            <p v-else-if="due" class="tm-uzum-pay__notice">
                <span class="tm-uzum-pay__mark" aria-hidden="true"><Icon name="clock" :size="16" :stroke="2.2" /></span>
                <span>{{ t('account.order.uzum.dueNote', { date: dueLabel }) }} <NuxtLink :to="localePath('/legal/offer')" target="_blank" class="tm-uzum-pay__terms">{{ t('account.order.uzum.terms') }}</NuxtLink></span>
            </p>
            <p v-else class="tm-uzum-pay__notice">
                <span class="tm-uzum-pay__mark" aria-hidden="true"><Icon name="clock" :size="16" :stroke="2.2" /></span>
                <span>{{ t('account.order.uzum.dueLater') }} <NuxtLink :to="localePath('/legal/offer')" target="_blank" class="tm-uzum-pay__terms">{{ t('account.order.uzum.terms') }}</NuxtLink></span>
            </p>

            <fieldset class="tm-uzum-pay__amounts">
                <legend class="tm-uzum-pay__label">{{ t('account.order.uzum.howMuch') }}</legend>

                <label v-for="option in options" :key="option.key" class="tm-uzum-pay__amount" :class="{ 'is-on': choice === option.key }">
                    <input v-model="choice" type="radio" :name="`${id}-amount`" :value="option.key" class="sr-only">
                    <span class="tm-uzum-pay__radio" aria-hidden="true" />
                    <span class="tm-uzum-pay__amount-name">{{ option.label }}</span>
                    <span class="tm-uzum-pay__amount-value">{{ sum(option.value) }}</span>
                    <span v-if="option.hint" class="tm-uzum-pay__amount-hint">{{ option.hint }}</span>
                </label>
            </fieldset>

            <div class="tm-uzum-pay__foot">
                <Button size="lg" :loading="starting" :disabled="!chosen" @click="pay">
                    {{ chosen ? t('account.order.uzum.pay', { amount: sum(chosen.value) }) : t('account.order.uzum.title') }}
                </Button>
                <p class="tm-uzum-pay__note">
                    <Icon name="shield" :size="15" :stroke="2" />
                    <span>{{ t('account.order.uzum.note') }}</span>
                </p>
            </div>
        </template>
    </section>
</template>

<script setup lang="ts">
import Button from '~/shared/components/button/Button.vue'
import Icon from '~/shared/components/icon/Icon.vue'
import Spinner from '~/shared/components/spinner/Spinner.vue'
import { useUzumPay } from './UzumPay.hooks'
import type { IUzumPayEmits, IUzumPayProps } from './UzumPay.d'

const props = defineProps<IUzumPayProps>()
const emit = defineEmits<IUzumPayEmits>()

const { t } = useI18n()
const localePath = useLocalePath()
const id = useId()

const { offer, options, choice, chosen, starting, result, resultAmount, visible, dueLabel, sum, pay } = useUzumPay(props, amount => emit('paid', amount))
</script>

<style lang="scss">
@use './_uzum-pay.scss';
</style>
