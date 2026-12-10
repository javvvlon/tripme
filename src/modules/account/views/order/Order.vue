<template>
    <div class="tm-my-order">
        <NuxtLink :to="localePath('/account')" class="tm-my-order__back">
            <Icon name="chevron-left" :size="16" />{{ t('account.order.back') }}
        </NuxtLink>

        <div v-if="status === 'pending' && !order" class="tm-my-order__state">
            <Spinner />
        </div>

        <div v-else-if="!order" class="tm-my-order__missing">
            <h1 class="tm-my-order__missing-title">{{ t('account.order.missingTitle') }}</h1>
            <p class="tm-my-order__missing-text">{{ t('account.order.missingText') }}</p>
        </div>

        <template v-else>
            <header class="tm-my-order__head">
                <div>
                    <p class="tm-my-order__no">{{ t('account.order.number', { n: order.ref }) }}</p>
                    <h1 class="tm-my-order__title">
                        {{ order.hotel_name || order.country || t('account.orders.untitled') }}
                    </h1>
                    <p v-if="order.hotel_name && order.country" class="tm-my-order__sub">{{ order.country }}</p>
                </div>

                <OrderStatusPill :status="order.status" />
            </header>

            <p class="tm-my-order__hint">{{ t(`account.statusHint.${order.status}`) }}</p>

            <SigningBanner :order-id="order.uuid" class="tm-my-order__signing" />

            <div class="tm-my-order__grid">
                <section class="tm-my-order__card">
                    <h2 class="tm-my-order__card-title">{{ t('account.order.trip') }}</h2>

                    <dl class="tm-my-order__rows">
                        <div><dt>{{ t('account.orders.dates') }}</dt><dd>{{ span(order.check_in, order.return_date) }}</dd></div>
                        <div v-if="order.nights"><dt>{{ t('account.order.nights') }}</dt><dd>{{ order.nights }}</dd></div>
                        <div><dt>{{ t('account.orders.travellers') }}</dt><dd>{{ travellers(order) }}</dd></div>
                        <div v-if="order.supplier_name"><dt>{{ t('account.order.operator') }}</dt><dd>{{ order.supplier_name }}</dd></div>
                        <div v-if="order.supplier_order_id"><dt>{{ t('account.order.booking') }}</dt><dd>{{ order.supplier_order_id }}</dd></div>
                        <div><dt>{{ t('account.orders.price') }}</dt><dd class="is-strong">{{ order.total_uzs ? sum(order.total_uzs) : price(order) }}</dd></div>
                    </dl>
                </section>

                <section class="tm-my-order__card">
                    <h2 class="tm-my-order__card-title">{{ t('account.order.manager') }}</h2>

                    <div v-if="order.manager" class="tm-my-order__person">
                        <span class="tm-my-order__person-avatar" aria-hidden="true">
                            <Icon name="user" :size="18" />
                        </span>
                        <div>
                            <strong class="tm-my-order__person-name">{{ order.manager.name }}</strong>
                            <span class="tm-my-order__person-role">{{ t('account.order.managerRole') }}</span>
                        </div>
                    </div>

                    <p v-else class="tm-my-order__muted">{{ t('account.order.noManager') }}</p>

                    <p class="tm-my-order__contact">
                        {{ t('account.order.contactLead') }}
                        <NuxtLink :to="localePath('/contact')">{{ t('account.order.contactLink') }}</NuxtLink>
                    </p>
                </section>
            </div>

            <EsimOffer v-if="['confirmed', 'paid', 'issued', 'travelling'].includes(order.status)" :country="order.country" class="tm-my-order__esim" />

            <section v-if="order.services?.length" class="tm-my-order__card">
                <div class="tm-my-order__card-head">
                    <h2 class="tm-my-order__card-title">{{ t('account.order.services') }}</h2>
                    <PaymentBadge :status="order.payment_status" />
                </div>

                <ul class="tm-my-order__services">
                    <li v-for="(service, i) in order.services" :key="i" class="tm-my-order__service">
                        <div>
                            <strong>{{ service.title }}</strong>
                            <span>{{ [service.kind, service.when].filter(Boolean).join(' · ') }}</span>
                        </div>
                        <div class="tm-my-order__service-price">
                            <strong v-if="service.gift" class="tm-my-order__gift"><Icon name="gift" :size="14" />{{ t('account.order.gift') }}</strong>
                            <template v-else>
                                <strong>{{ service.price }}</strong>
                                <span v-if="service.uzs && !service.price.includes('сум')">≈ {{ sum(service.uzs) }}</span>
                            </template>
                        </div>
                    </li>
                </ul>

                <dl class="tm-my-order__totals">
                    <div><dt>{{ t('account.order.total') }}</dt><dd>{{ sum(order.total_uzs) }}</dd></div>
                    <div><dt>{{ t('account.order.paid') }}</dt><dd>{{ sum(order.received_uzs) }}</dd></div>
                    <div class="is-due">
                        <dt>
                            {{ t('account.order.due') }}
                            <small v-if="order.balance_due" class="tm-my-order__rate" :class="{ 'is-late': order.balance_due.overdue }">{{ t(order.balance_due.overdue ? 'account.order.dueLate' : 'account.order.dueBy', { date: dueDate(order.balance_due.date) }) }}</small>
                            <small v-if="order.balance_uzs && order.rates_date" class="tm-my-order__rate">{{ t(order.rates_basis === 'cbu' ? 'account.order.dueAtCbu' : 'account.order.dueAt', { date: order.rates_date.split('-').reverse().join('.') }) }}</small>
                        </dt>
                        <dd>{{ sum(order.balance_uzs) }}</dd>
                    </div>
                </dl>
            </section>

            <UzumPay :order-id="order.uuid" :due="order.balance_due" class="tm-my-order__pay" @paid="onPaid" />

            <section class="tm-my-order__card">
                <div class="tm-my-order__card-head">
                    <h2 class="tm-my-order__card-title">{{ t('account.order.documents') }}</h2>
                    <label class="tm-my-order__upload" :class="{ 'is-busy': uploading }">
                        <input type="file" class="sr-only" accept="image/png,image/jpeg,image/webp,application/pdf" :disabled="uploading" @change="upload">
                        <Icon name="upload" :size="15" />
                        {{ uploading ? t('account.order.uploading') : t('account.order.upload') }}
                    </label>
                </div>

                <p v-if="!order.documents.length" class="tm-my-order__muted">{{ t('account.order.noDocuments') }}</p>

                <ul v-else class="tm-my-order__docs">
                    <li v-for="document in order.documents" :key="document.id" class="tm-my-order__doc">
                        <span class="tm-my-order__doc-icon" aria-hidden="true"><Icon name="doc" :size="18" /></span>

                        <div class="tm-my-order__doc-text">
                            <button type="button" class="tm-my-order__doc-name" :disabled="openingDocument === document.id" @click="openDocument(document.id)">
                                {{ document.name }}
                            </button>
                            <span class="tm-my-order__doc-meta">
                                {{ t(`account.documentKinds.${document.kind}`) }} · {{ weight(document.size) }} · {{ day(document.created_at) }}
                            </span>
                        </div>

                        <Button size="sm" variant="ghost" :loading="openingDocument === document.id" @click="openDocument(document.id)">
                            {{ t('account.order.download') }}
                        </Button>
                        <button
                            v-if="document.kind === 'client_upload'"
                            type="button" class="tm-my-order__doc-remove"
                            :aria-label="t('account.order.removeFile')"
                            @click="removeOwn(document.id, document.name)"
                        >
                            <Icon name="trash" :size="16" />
                        </button>
                    </li>
                </ul>
            </section>

            <section class="tm-my-order__card">
                <h2 class="tm-my-order__card-title">{{ t('account.order.history') }}</h2>

                <PaymentHistory
                    v-if="order.payments?.length"
                    :payments="order.payments" :total-uzs="order.total_uzs" :received-uzs="order.received_uzs"
                />

                <ol v-if="history.length" class="tm-my-order__events">
                    <li v-for="(event, i) in history" :key="i" class="tm-my-order__event" :class="{ 'is-current': i === 0 }">
                        <span class="tm-my-order__event-dot" aria-hidden="true" />
                        <div>
                            <strong class="tm-my-order__event-status">{{ t(`account.status.${event.to}`) }}</strong>
                            <span class="tm-my-order__event-when">{{ moment(event.at) }}</span>
                        </div>
                    </li>
                </ol>

                <p v-else class="tm-my-order__muted">{{ t('account.order.noHistory') }}</p>
            </section>
        </template>
    </div>
</template>

<script setup lang="ts">
import SigningBanner from '~/modules/account/components/signingBanner/SigningBanner.vue'
import Button from '~/shared/components/button/Button.vue'
import Icon from '~/shared/components/icon/Icon.vue'
import Spinner from '~/shared/components/spinner/Spinner.vue'
import OrderStatusPill from '~/modules/account/components/orderStatusPill/OrderStatusPill.vue'
import PaymentBadge from '~/modules/finance/components/paymentBadge/PaymentBadge.vue'
import EsimOffer from '~/modules/esim/components/esimOffer/EsimOffer.vue'
import UzumPay from '~/modules/account/components/uzumPay/UzumPay.vue'
import PaymentHistory from '~/modules/account/components/paymentHistory/PaymentHistory.vue'
import { useOrderWords } from '~/modules/account/hooks/use-order-words'
import { useCustomerOrder } from './Order.hooks'

const { t, locale } = useI18n()

const sum = (value: number) => `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(value)} ${t('cms.finance.sum')}`
const localePath = useLocalePath()

const { order, status, history, uploading, upload, removeOwn, openDocument, openingDocument, refresh } = useCustomerOrder()

const dueDate = (value: string) => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${value}T00:00:00`))

async function onPaid() {
    await refresh()
}
const { day, moment, span, travellers, price } = useOrderWords()

const weight = (bytes: number): string =>
    bytes >= 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`

useSeoMeta({
  title: () => (order.value ? t('account.order.seoTitle', { n: order.value.ref }) : t('account.orders.seoTitle')),
  robots: 'noindex, nofollow',
})
</script>

<style lang="scss">
@use './_order.scss';
</style>
