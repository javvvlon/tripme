<template>
    <section class="tm-paynet-panel" :aria-label="t('cms.finance.paynet.title')">
        <div class="tm-paynet-panel__head">
            <span class="tm-paynet-panel__mark" aria-hidden="true"><Icon name="phone" :size="16" /></span>
            <div class="tm-paynet-panel__heading">
                <h3 class="tm-paynet-panel__title">{{ t('cms.finance.paynet.title') }}</h3>
                <p class="tm-paynet-panel__lead">{{ t('cms.finance.paynet.lead') }}</p>
            </div>
        </div>

        <div class="tm-paynet-panel__body">
            <button type="button" class="tm-paynet-panel__number" :title="t('cms.finance.paynet.copyNumber')" @click="copy('number')">
                <span class="tm-paynet-panel__number-label">{{ t('cms.finance.paynet.number') }}</span>
                <span class="tm-paynet-panel__number-value">{{ number }}</span>
                <span class="tm-paynet-panel__number-hint">
                    <Icon :name="copied === 'number' ? 'check' : 'copy'" :size="14" />
                    {{ copied === 'number' ? t('cms.finance.paynet.copied') : t('cms.finance.paynet.copyNumber') }}
                </span>
            </button>

            <dl class="tm-paynet-panel__amounts">
                <div v-if="depositDueUzs > 0">
                    <dt>{{ t('cms.finance.paynet.deposit') }}</dt>
                    <dd>{{ sum(depositDueUzs) }}</dd>
                </div>
                <div>
                    <dt>{{ t('cms.finance.paynet.full') }}</dt>
                    <dd>{{ sum(balanceUzs) }}</dd>
                </div>
            </dl>
        </div>

        <Button type="button" size="sm" variant="secondary" :icon="copied === 'message' ? 'check' : 'copy'" class="tm-paynet-panel__message" @click="copy('message')">
            {{ copied === 'message' ? t('cms.finance.paynet.copied') : t('cms.finance.paynet.copyMessage') }}
        </Button>
    </section>
</template>

<script setup lang="ts">
import Button from '~/shared/components/button/Button.vue'
import type { IPaynetPanelProps } from './PaynetPanel.d'

const COPIED_MS = 2400

const props = defineProps<IPaynetPanelProps>()

const { t, locale } = useI18n()

const copied = ref<'number' | 'message' | null>(null)

let timer: ReturnType<typeof setTimeout> | null = null

const sum = (value: number) => `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(value)} ${t('cms.finance.sum')}`

const message = () => t('cms.finance.paynet.message', {
    service: props.service,
    number: props.number,
    amount: sum(props.balanceUzs),
    deposit: props.depositDueUzs > 0 ? t('cms.finance.paynet.messageDeposit', { amount: sum(props.depositDueUzs) }) : '',
})

async function copy(what: 'number' | 'message') {
    try {
        await navigator.clipboard.writeText(what === 'number' ? String(props.number) : message())
        copied.value = what
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => { copied.value = null }, COPIED_MS)
    }
    catch {
        copied.value = null
    }
}

onBeforeUnmount(() => { if (timer) clearTimeout(timer) })
</script>

<style lang="scss">
@use '../../../../shared/styles/utils' as *;

.tm-paynet-panel {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-top: 18px;
    padding: 16px;
    border: 1px solid var(--tm-border-1);
    border-radius: 14px;
    background: color-mix(in srgb, var(--tm-ink-1) 3%, var(--tm-surface-1));

    &__head {
        display: flex;
        align-items: flex-start;
        gap: 12px;
    }

    &__mark {
        display: inline-grid;
        flex: none;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: 9px;
        background: var(--tm-cms-accent, var(--tm-ink-1));
        color: #FFFFFF;
    }

    &__heading {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

    &__title {
        margin: 0;
        color: var(--tm-ink-1);
        font-size: size(15);
        font-weight: 700;
    }

    &__lead {
        margin: 0;
        color: var(--tm-ink-3);
        font-size: size(13);
        line-height: 1.45;
    }

    &__body {
        display: flex;
        flex-wrap: wrap;
        align-items: stretch;
        gap: 12px;
    }

    &__number {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        min-width: 150px;
        padding: 10px 14px;
        border: 1px dashed color-mix(in srgb, var(--tm-ink-1) 28%, transparent);
        border-radius: 12px;
        background: var(--tm-surface-1);
        color: var(--tm-ink-1);
        font: inherit;
        text-align: left;
        cursor: copy;
        transition: border-color .15s ease, background .15s ease;

        &:hover { border-color: var(--tm-ink-1); }

        &:focus-visible {
            outline: 2px solid var(--tm-ink-1);
            outline-offset: 2px;
        }
    }

    &__number-label {
        color: var(--tm-ink-3);
        font-size: size(11);
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
    }

    &__number-value {
        @include mono;

        font-size: size(24);
        font-weight: 700;
        letter-spacing: .04em;
    }

    &__number-hint {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        color: var(--tm-ink-3);
        font-size: size(12);
        font-weight: 600;
    }

    &__amounts {
        display: flex;
        flex: 1;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        min-width: 180px;
        margin: 0;

        div {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 12px;
        }

        dt {
            color: var(--tm-ink-3);
            font-size: size(13);
        }

        dd {
            margin: 0;
            color: var(--tm-ink-1);
            font-size: size(14);
            font-weight: 700;
            font-variant-numeric: tabular-nums;
        }
    }

    &__message { align-self: flex-start; }
}
</style>
