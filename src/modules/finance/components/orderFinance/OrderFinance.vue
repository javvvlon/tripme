<template>
    <section class="tm-finance">
        <header class="tm-finance__head">
            <h2 class="tm-finance__title">{{ t('cms.finance.title') }}</h2>
            <PaymentBadge v-if="finance" :status="finance.payment_status" />
        </header>

        <p v-if="loading && !finance" class="tm-finance__muted">{{ t('cms.loading') }}</p>

        <template v-else-if="finance">
            <dl class="tm-finance__totals">
                <div>
                    <dt>{{ t('cms.finance.total') }}</dt>
                    <dd class="is-strong">{{ sum(finance.total_uzs) }}</dd>
                </div>
                <div>
                    <dt>{{ t('cms.finance.received') }}</dt>
                    <dd class="is-good">{{ sum(finance.received_uzs) }}</dd>
                </div>
                <div v-if="finance.overpaid_uzs">
                    <dt>{{ t('cms.finance.overpaid') }}</dt>
                    <dd class="is-warn">{{ sum(finance.overpaid_uzs) }}</dd>
                </div>
                <div v-else>
                    <dt>
                        {{ t('cms.finance.balance') }}
                        <small v-if="finance.balance_uzs && finance.rates_date" class="tm-order-finance__rate">{{ t(finance.rates_basis === 'cbu' ? 'cms.finance.rateAtCbu' : finance.rates_basis === 'contract' ? 'cms.finance.rateAtContract' : 'cms.finance.rateAt', { date: finance.rates_date.split('-').reverse().join('.') }) }}</small>
                    </dt>
                    <dd>{{ sum(finance.balance_uzs) }}</dd>
                </div>

                <template v-if="finance.revenue_uzs !== null">
                    <div class="is-split">
                        <dt>{{ t('cms.finance.suppliers') }}</dt>
                        <dd>{{ sum(finance.paid_to_suppliers_uzs ?? 0) }}</dd>
                    </div>
                    <div>
                        <dt>{{ t('cms.finance.revenue') }}</dt>
                        <dd class="is-good is-strong">{{ sum(finance.revenue_uzs) }}</dd>
                    </div>
                </template>
            </dl>

            <p v-if="finance.legacy_paid" class="tm-finance__muted">{{ t('cms.finance.legacyPaid') }}</p>

            <p v-if="finance.missing_rates" class="tm-finance__warning" role="status">
                {{ t('cms.finance.missingRates', { n: finance.missing_rates }) }}
            </p>

            <div v-if="!finance.legacy_paid && !['paid', 'overpaid'].includes(finance.payment_status)" class="tm-finance__deposit">
                <div class="tm-finance__deposit-row">
                    <span>
                        {{ t('cms.finance.deposit', { percent: finance.deposit_percent }) }}
                        <template v-if="finance.deposit_met"> · {{ t('cms.finance.depositMet') }}</template>
                    </span>
                    <span class="tm-finance__muted">
                        {{ t('cms.finance.depositOf', { received: sum(Math.min(Math.max(0, finance.received_uzs), finance.deposit_uzs)), deposit: sum(finance.deposit_uzs) }) }}
                    </span>
                </div>

                <div class="tm-finance__bar" role="progressbar" :aria-valuenow="depositProgress" aria-valuemin="0" aria-valuemax="100">
                    <span :class="{ 'is-met': finance.deposit_met }" :style="{ width: `${depositProgress}%` }" />
                </div>

                <div v-if="editingDeposit" class="tm-finance__deposit-edit">
                    <Input v-model="depositDraft" type="number" :label="t('cms.finance.depositLabel')" />
                    <Button type="button" size="sm" :disabled="busy" @click="saveDeposit">{{ t('cms.save') }}</Button>
                    <Button type="button" size="sm" variant="ghost" @click="editingDeposit = false">{{ t('common.cancel') }}</Button>
                </div>
                <button v-else type="button" class="tm-finance__link" @click="editDeposit">{{ t('cms.finance.depositEdit') }}</button>

                <div class="tm-finance__due">
                    <div class="tm-finance__deposit-row">
                        <span>{{ t('cms.finance.dueTitle') }}</span>
                        <span :class="finance.balance_due?.overdue ? 'tm-finance__due-late' : 'tm-finance__muted'">
                            {{ finance.balance_due ? dueLabel : t('cms.finance.dueNone') }}
                            <template v-if="finance.balance_due?.overdue"> · {{ t('cms.finance.dueOverdue') }}</template>
                        </span>
                    </div>
                    <p v-if="finance.balance_due?.source === 'default'" class="tm-finance__muted">{{ t('cms.finance.dueDefault', { days: 14 }) }}</p>

                    <div v-if="editingDue" class="tm-finance__deposit-edit">
                        <Input v-model="dueDraft" type="date" :label="t('cms.finance.dueLabel')" />
                        <Button type="button" size="sm" :disabled="busy || !dueDraft" @click="saveDue()">{{ t('cms.save') }}</Button>
                        <Button v-if="finance.balance_due?.source === 'manager'" type="button" size="sm" variant="ghost" :disabled="busy" @click="saveDue(true)">{{ t('cms.finance.dueReset') }}</Button>
                        <Button type="button" size="sm" variant="ghost" @click="editingDue = false">{{ t('common.cancel') }}</Button>
                    </div>
                    <button v-else type="button" class="tm-finance__link" @click="editDue">{{ finance.balance_due?.source === 'manager' ? t('cms.finance.dueEdit') : t('cms.finance.dueSet') }}</button>
                </div>
            </div>

            <div class="tm-finance__payments">
                <h3 class="tm-finance__subtitle">{{ t('cms.finance.payments') }}</h3>

                <p v-if="finance.fiscal_missing" class="tm-finance__warning" role="status">
                    {{ t('cms.finance.fiscal.missing', { n: finance.fiscal_missing }, finance.fiscal_missing) }}
                </p>

                <p v-if="!rows.length" class="tm-finance__muted">{{ t('cms.finance.noPayments') }}</p>

                <ul v-else class="tm-finance__list">
                    <li v-for="row in rows" :key="row.uuid" class="tm-finance__payment" :class="{ 'is-reversed': row.reversed, 'is-reversal': row.reverses }">
                        <div class="tm-finance__payment-main">
                            <span class="tm-finance__payment-title">
                                {{ row.title }}
                                <span v-if="row.reversed" class="tm-finance__tag">{{ t('cms.finance.reversed') }}</span>
                                <span v-if="row.refundTag" class="tm-finance__tag">{{ row.refundTag }}</span>
                            </span>
                            <span class="tm-finance__muted">{{ row.meta }}</span>
                            <span v-if="row.note" class="tm-finance__muted">{{ row.note }}</span>
                            <span class="tm-finance__payment-links">
                                <button
                                    v-if="row.receipt" type="button" class="tm-finance__link"
                                    :disabled="openingReceipt === row.receipt.id"
                                    @click="openReceipt(row.receipt.id)"
                                >
                                    {{ t('cms.finance.receiptLink') }}
                                </button>
                                <a v-if="row.fiscal" :href="row.fiscal.url" target="_blank" rel="noopener noreferrer" class="tm-finance__link">
                                    {{ row.fiscalLabel }}
                                </a>
                                <button v-if="row.canReplaceFiscal" type="button" class="tm-finance__link is-quiet" :disabled="busy" @click="openFiscal(row)">
                                    {{ t('cms.finance.fiscal.replace') }}
                                </button>
                                <button v-if="row.canAddFiscal" type="button" class="tm-finance__link" :class="{ 'is-warn': row.fiscal_missing }" :disabled="busy" @click="openFiscal(row)">
                                    {{ t('cms.finance.fiscal.add') }}
                                </button>
                                <button v-if="row.canReverse" type="button" class="tm-finance__link is-danger" :disabled="busy" @click="undo(row)">
                                    {{ t('cms.finance.reverse') }}
                                </button>
                                <button v-if="row.canRefund && refunding !== row.uuid" type="button" class="tm-finance__link is-danger" :disabled="busy" @click="openRefund(row)">
                                    {{ t('cms.finance.uzumRefund') }}
                                </button>
                            </span>
                        </div>

                        <div class="tm-finance__payment-amount" :class="{ 'is-out': row.outgoing }">
                            <span>{{ row.main }}</span>
                            <span v-if="row.sub" class="tm-finance__muted">{{ row.sub }}</span>
                        </div>

                        <form v-if="refunding === row.uuid" class="tm-finance__refund" @submit.prevent="submitRefund(row)">
                            <div class="tm-finance__refund-row">
                                <PriceInput v-model="refundDraft" :label="t('cms.finance.uzumRefundAmount')" :currency="t('cms.finance.sum')" class="tm-finance__refund-amount" />
                                <div class="tm-finance__refund-actions">
                                    <Button type="submit" variant="danger" :loading="busy" :disabled="!refundDraft">{{ t('cms.finance.uzumRefundConfirm') }}</Button>
                                    <Button type="button" variant="secondary" :disabled="busy" @click="closeRefund">{{ t('cms.finance.cancel') }}</Button>
                                </div>
                            </div>
                            <p class="tm-finance__refund-meta">
                                {{ refundLeft?.refunded ? t('cms.finance.uzumRefunded', { done: sum(refundLeft.refunded), left: sum(refundLeft.left) }) : t('cms.finance.uzumRefundHint') }}
                            </p>
                        </form>
                    </li>
                </ul>
            </div>


            <Button type="button" icon="plus" class="tm-finance__record" @click="openForm">
                {{ t('cms.finance.record') }}
            </Button>

            <Modal
                v-model="paying"
                :title="t('cms.finance.record')"
                :confirm-label="t('cms.finance.form.save')"
                :busy="busy"
                :disabled="!canSave"
                size="md"
                @confirm="submit"
            >
                <div class="tm-finance__form">
                <div class="tm-finance__grid">
                    <Combobox v-model="draft.direction" variant="field" :label="t('cms.finance.form.direction')" :options="directions" />
                    <Combobox v-model="draft.method" variant="field" :label="t('cms.finance.form.method')" :options="methods" />
                    <PriceInput v-model="draft.amount" :label="t('cms.finance.form.amount')" />
                    <Combobox v-model="draft.currency" variant="field" :label="t('cms.finance.form.currency')" :options="currencies" />
                    <Input v-if="draft.currency !== 'UZS'" v-model="draft.fxRate" inputmode="decimal" :label="t('cms.finance.form.rate')" :hint="t('cms.finance.form.rateHint')" />
                    <Input v-model="draft.paidAt" type="date" :label="t('cms.finance.form.paidAt')" />
                </div>

                <div class="tm-finance__file">
                    <span class="tm-finance__file-label">
                        {{ t('cms.finance.form.receipt') }}<template v-if="needsReceipt"> *</template>
                    </span>

                    <label v-if="!draft.receipt" class="tm-finance__drop" :class="{ 'is-required': needsReceipt }">
                        <input type="file" class="tm-finance__file-input" accept="image/png,image/jpeg,image/webp,application/pdf" @change="pickReceipt">
                        <span class="tm-finance__drop-icon" aria-hidden="true"><Icon name="upload" :size="18" /></span>
                        <span class="tm-finance__drop-text">
                            <strong>{{ t('cms.finance.form.receiptPick') }}</strong>
                            <small>{{ needsReceipt ? t('cms.finance.form.receiptRequired') : t('cms.finance.form.receiptHint') }}</small>
                        </span>
                    </label>

                    <div v-else class="tm-finance__picked">
                        <span class="tm-finance__drop-icon" aria-hidden="true"><Icon :name="draft.receipt.type.startsWith('image/') ? 'image' : 'doc'" :size="18" /></span>
                        <span class="tm-finance__picked-name">{{ draft.receipt.name }}</span>
                        <span class="tm-finance__picked-size">{{ fileSize(draft.receipt.size) }}</span>
                        <button type="button" class="tm-finance__picked-remove" :aria-label="t('cms.finance.form.receiptRemove')" :disabled="busy" @click="draft.receipt = null">
                            <Icon name="close" :size="16" />
                        </button>
                    </div>
                </div>

                <Input
                    v-if="needsReceipt" v-model="draft.fiscalUrl" inputmode="url"
                    :label="t('cms.finance.fiscal.formLabel')" :hint="t('cms.finance.fiscal.formHint')"
                />
                <Combobox
                    v-if="needsReceipt && draft.fiscalUrl.trim()" v-model="draft.fiscalKind" variant="field"
                    :label="t('cms.finance.fiscal.kind')" :options="draftFiscalKinds"
                />

                <Input v-model="draft.note" :label="t('cms.finance.form.note')" />

                <p v-if="draftUzs !== null && draft.currency !== 'UZS'" class="tm-finance__muted">≈ {{ sum(draftUzs) }}</p>
                </div>
            </Modal>

            <Modal
                v-model="fiscalOpen"
                :title="t('cms.finance.fiscal.title')"
                :confirm-label="t('cms.save')"
                :busy="busy"
                :disabled="!fiscalReady"
                size="sm"
                @confirm="saveFiscal"
            >
                <div class="tm-finance__form">
                    <p v-if="fiscalFor" class="tm-finance__muted">
                        {{ t('cms.finance.fiscal.for', { amount: sum(fiscalFor.amount_uzs), date: fiscalFor.paid_at.split('-').reverse().join('.') }) }}
                    </p>
                    <Combobox v-model="fiscalDraft.kind" variant="field" :label="t('cms.finance.fiscal.kind')" :options="fiscalKinds" />
                    <Input v-model="fiscalDraft.url" inputmode="url" :label="t('cms.finance.fiscal.url')" :hint="t('cms.finance.fiscal.urlHint')" />
                </div>
            </Modal>
        </template>
    </section>
</template>

<script setup lang="ts">
import Button from '~/shared/components/button/Button.vue'
import Modal from '~/shared/components/modal/Modal.vue'
import PaymentBadge from '~/modules/finance/components/paymentBadge/PaymentBadge.vue'
import PriceInput from '~/shared/components/priceInput/PriceInput.vue'
import { useOrderFinance } from './OrderFinance.hooks'
import type { IOrderFinanceProps } from './OrderFinance.d'

const props = defineProps<IOrderFinanceProps>()

const fileSize = (bytes: number) => bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

const { t } = useI18n()

const {
    finance, loading, busy, paying, draft, rows, directions, methods, currencies,
    refunding, refundDraft, refundLeft, openRefund, closeRefund, submitRefund,
    fiscalOpen, fiscalFor, fiscalDraft, fiscalKinds, draftFiscalKinds, fiscalReady, openFiscal, saveFiscal,
    needsReceipt, draftUzs, canSave, depositProgress, editingDeposit, depositDraft, editingDue, dueDraft, dueLabel, editDue, saveDue,
    sum, openForm, pickReceipt, openReceipt, openingReceipt, submit, undo, editDeposit, saveDeposit, reload,
} = useOrderFinance(props, next => props.onChanged?.(next))

defineExpose({ reload, openForm })
</script>

<style lang="scss">
@use './_order-finance.scss';
</style>
