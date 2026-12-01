<template>
    <section class="tm-paynet-pay" :class="{ 'is-arrived': arrived !== null }" :aria-labelledby="`${id}-title`">
        <header class="tm-paynet-pay__head">
            <span class="tm-paynet-pay__eyebrow">{{ t('account.order.paynet.eyebrow') }}</span>
            <h2 :id="`${id}-title`" class="tm-paynet-pay__title">{{ t('account.order.paynet.title') }}</h2>
            <p class="tm-paynet-pay__lead">{{ t('account.order.paynet.lead') }}</p>
        </header>

        <p v-if="arrived !== null" class="tm-paynet-pay__arrived" role="status">
            <span class="tm-paynet-pay__arrived-mark" aria-hidden="true"><Icon name="check" :size="16" :stroke="2.6" /></span>
            {{ t('account.order.paynet.arrived', { amount: sum(arrived) }) }}
        </p>

        <div class="tm-paynet-pay__grid">
            <button type="button" class="tm-paynet-pay__number" @click="copy('number')">
                <span class="tm-paynet-pay__label">{{ t('account.order.paynet.number') }}</span>
                <span class="tm-paynet-pay__number-value">{{ number }}</span>
                <span class="tm-paynet-pay__copy" :class="{ 'is-done': copied === 'number' }">
                    <Icon :name="copied === 'number' ? 'check' : 'copy'" :size="15" :stroke="2.2" />
                    {{ copied === 'number' ? t('account.order.paynet.copied') : t('account.order.paynet.copyNumber') }}
                </span>
            </button>

            <fieldset class="tm-paynet-pay__amounts">
                <legend class="tm-paynet-pay__label">{{ t('account.order.paynet.howMuch') }}</legend>

                <label v-for="option in options" :key="option.key" class="tm-paynet-pay__amount" :class="{ 'is-on': choice === option.key }">
                    <input v-model="choice" type="radio" :name="`${id}-amount`" :value="option.key" class="sr-only">
                    <span class="tm-paynet-pay__radio" aria-hidden="true" />
                    <span class="tm-paynet-pay__amount-text">
                        <span class="tm-paynet-pay__amount-name">{{ option.label }}</span>
                        <span v-if="option.hint" class="tm-paynet-pay__amount-hint">{{ option.hint }}</span>
                    </span>
                    <span class="tm-paynet-pay__amount-value">{{ sum(option.value) }}</span>
                </label>

                <button type="button" class="tm-paynet-pay__copy-amount" @click="copy('amount')">
                    <Icon :name="copied === 'amount' ? 'check' : 'copy'" :size="14" :stroke="2.2" />
                    {{ copied === 'amount' ? t('account.order.paynet.copied') : t('account.order.paynet.copyAmount') }}
                </button>
            </fieldset>
        </div>

        <ol class="tm-paynet-pay__steps">
            <li><span aria-hidden="true">1</span>{{ t('account.order.paynet.steps.open') }}</li>
            <li><span aria-hidden="true">2</span>{{ t('account.order.paynet.steps.find', { service, number }) }}</li>
            <li><span aria-hidden="true">3</span>{{ t('account.order.paynet.steps.pay') }}</li>
        </ol>

        <p v-if="waiting" class="tm-paynet-pay__waiting" role="status">
            <span class="tm-paynet-pay__pulse" aria-hidden="true" />
            {{ t('account.order.paynet.waiting') }}
        </p>
    </section>
</template>

<script setup lang="ts">
import type { IPaynetPayEmits, IPaynetPayProps } from './PaynetPay.d'

const COPIED_MS = 2400

const props = defineProps<IPaynetPayProps>()
const emit = defineEmits<IPaynetPayEmits>()

const { t, locale } = useI18n()
const id = useId()

const choice = ref<'deposit' | 'full'>(props.depositDueUzs > 0 ? 'deposit' : 'full')
const copied = ref<'number' | 'amount' | null>(null)
const waiting = ref(false)
const arrived = ref<number | null>(null)
const baseline = ref(props.receivedUzs)

let timer: ReturnType<typeof setTimeout> | null = null

const sum = (value: number) => `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(value)} ${t('cms.finance.sum')}`

const options = computed(() => [
    ...(props.depositDueUzs > 0 && props.depositDueUzs < props.balanceUzs
        ? [{ key: 'deposit' as const, label: t('account.order.paynet.deposit'), hint: t('account.order.paynet.depositHint'), value: props.depositDueUzs }]
        : []),
    { key: 'full' as const, label: t('account.order.paynet.full'), hint: '', value: props.balanceUzs },
])

const chosen = computed(() => options.value.find(option => option.key === choice.value) ?? options.value.at(-1)!)

watch(options, (list) => {
    if (!list.some(option => option.key === choice.value)) choice.value = 'full'
})

watch(() => props.receivedUzs, (received) => {
    if (received <= baseline.value) return

    arrived.value = received - baseline.value
    baseline.value = received
    waiting.value = false
    emit('arrived', arrived.value)
})

async function copy(what: 'number' | 'amount') {
    try {
        await navigator.clipboard.writeText(what === 'number' ? String(props.number) : String(Math.round(chosen.value.value)))
        copied.value = what
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => { copied.value = null }, COPIED_MS)
    }
    catch {
        copied.value = null
    }

    if (!waiting.value) {
        waiting.value = true
        arrived.value = null
        emit('watch')
    }
}

onBeforeUnmount(() => { if (timer) clearTimeout(timer) })
</script>

<style lang="scss">
@use '../../../../shared/styles/utils' as *;

.tm-paynet-pay {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 22px;
    border: 1px solid var(--tm-border-1);
    border-radius: radius('md');
    background: var(--tm-surface-1);

    &__head {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    &__eyebrow,
    &__label {
        color: var(--tm-ink-3);
        font-size: size(12);
        font-weight: 700;
        letter-spacing: .06em;
        text-transform: uppercase;
    }

    &__title {
        margin: 0;
        color: var(--tm-ink-1);
        font-family: var(--tm-font-display-primary);
        font-size: size(21);
        font-weight: 700;
    }

    &__lead {
        margin: 0;
        max-width: 60ch;
        color: var(--tm-ink-2);
        font-size: size(15);
        line-height: 1.5;
    }

    &__arrived {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 0;
        padding: 12px 14px;
        border-radius: radius('sm');
        background: var(--tm-status-success-soft);
        color: var(--tm-status-success-ink);
        font-size: size(15);
        font-weight: 700;
        animation: tm-paynet-arrive .5s cubic-bezier(.32, .72, 0, 1);
    }

    &__arrived-mark {
        display: inline-grid;
        flex: none;
        place-items: center;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: var(--tm-status-success-ink);
        color: var(--tm-surface-1);
    }

    &__grid {
        display: grid;
        grid-template-columns: minmax(0, 220px) minmax(0, 1fr);
        gap: 14px;
    }

    &__number {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
        padding: 16px;
        border: 1.5px dashed var(--tm-border-1);
        border-radius: radius('sm');
        background: color-mix(in srgb, var(--tm-ink-1) 3%, var(--tm-surface-1));
        color: var(--tm-ink-1);
        font: inherit;
        text-align: left;
        cursor: copy;
        transition: border-color .15s ease;

        &:hover { border-color: var(--tm-brand-primary); }

        &:focus-visible {
            outline: 2px solid var(--tm-brand-primary);
            outline-offset: 2px;
        }
    }

    &__number-value {
        @include mono;

        font-size: size(38);
        font-weight: 700;
        letter-spacing: .05em;
        line-height: 1;
    }

    &__copy {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: radius('pill');
        background: var(--tm-brand-primary);
        color: var(--tm-brand-on-primary, #FFFFFF);
        font-size: size(13);
        font-weight: 700;

        &.is-done {
            background: var(--tm-status-success-soft);
            color: var(--tm-status-success-ink);
        }
    }

    &__amounts {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;

        legend { margin-bottom: 8px; }
    }

    &__amount {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border: 1px solid var(--tm-border-1);
        border-radius: radius('sm');
        cursor: pointer;
        transition: border-color .15s ease, background .15s ease;

        &:hover { border-color: var(--tm-ink-4); }

        &.is-on {
            border-color: var(--tm-brand-primary);
            background: color-mix(in srgb, var(--tm-brand-primary) 7%, var(--tm-surface-1));
        }

        &:focus-within { outline: 2px solid var(--tm-brand-primary); outline-offset: 2px; }
    }

    &__radio {
        width: 18px;
        height: 18px;
        border: 2px solid var(--tm-ink-4);
        border-radius: 50%;

        .is-on & {
            border: 5px solid var(--tm-brand-primary);
        }
    }

    &__amount-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

    &__amount-name {
        color: var(--tm-ink-1);
        font-size: size(15);
        font-weight: 600;
    }

    &__amount-hint {
        color: var(--tm-ink-3);
        font-size: size(13);
        line-height: 1.4;
    }

    &__amount-value {
        color: var(--tm-ink-1);
        font-size: size(16);
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }

    &__copy-amount {
        display: inline-flex;
        align-items: center;
        align-self: flex-start;
        gap: 6px;
        padding: 4px 2px;
        border: 0;
        background: none;
        color: var(--tm-ink-2);
        font: inherit;
        font-size: size(13);
        font-weight: 600;
        cursor: pointer;

        &:hover { color: var(--tm-ink-1); text-decoration: underline; }
    }

    &__steps {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;

        li {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            color: var(--tm-ink-2);
            font-size: size(14);
            line-height: 1.45;
        }

        span {
            display: inline-grid;
            flex: none;
            place-items: center;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: color-mix(in srgb, var(--tm-ink-1) 8%, transparent);
            color: var(--tm-ink-1);
            font-size: size(12);
            font-weight: 700;
        }
    }

    &__waiting {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 0;
        color: var(--tm-ink-2);
        font-size: size(14);
    }

    &__pulse {
        position: relative;
        flex: none;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--tm-brand-primary);

        &::after {
            content: '';
            position: absolute;
            inset: -4px;
            border: 2px solid var(--tm-brand-primary);
            border-radius: 50%;
            animation: tm-paynet-pulse 1.6s ease-out infinite;
        }
    }

    @media #{$until-md} {
        padding: 18px 16px;

        &__grid,
        &__steps { grid-template-columns: minmax(0, 1fr); }

        &__number {
            flex-direction: row;
            flex-wrap: wrap;
            align-items: center;
        }

        &__number-value { font-size: size(32); }
    }

    @media (prefers-reduced-motion: reduce) {
        &__arrived { animation: none; }

        &__pulse::after { animation: none; }
    }
}

@keyframes tm-paynet-pulse {
    from { opacity: .8; transform: scale(.6); }
    to { opacity: 0; transform: scale(1.6); }
}

@keyframes tm-paynet-arrive {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: none; }
}
</style>
