<template>
    <div class="tm-paynet">
        <SectionHead :level="1" :title="t('cms.paynet.title')" :sub="t('cms.paynet.lead')" />

        <section v-if="report && !report.enabled" class="tm-paynet__off" role="status">
            <Icon name="shield" :size="18" />
            <div>
                <strong>{{ t('cms.paynet.off') }}</strong>
                <p>{{ t('cms.paynet.offHint') }}</p>
            </div>
        </section>

        <div class="tm-paynet__bar">
            <Tabs v-model="period" :items="periodItems" variant="segment" :aria-label="t('cms.paynet.period')" />
            <div class="tm-paynet__dates">
                <Input :model-value="from" type="date" :label="t('cms.paynet.from')" dense @update:model-value="pick('from', String($event))" />
                <Input :model-value="to" type="date" :label="t('cms.paynet.to')" dense @update:model-value="pick('to', String($event))" />
            </div>
        </div>

        <dl v-if="report" class="tm-paynet__tiles">
            <div class="tm-paynet__tile">
                <dt>{{ t('cms.paynet.received') }}</dt>
                <dd class="is-good">{{ sum(report.received_uzs) }}</dd>
            </div>
            <div class="tm-paynet__tile">
                <dt>{{ t('cms.paynet.cancelled') }}</dt>
                <dd>{{ sum(report.cancelled_uzs) }}</dd>
            </div>
            <div class="tm-paynet__tile">
                <dt>{{ t('cms.paynet.count') }}</dt>
                <dd>{{ report.count }}</dd>
            </div>
        </dl>

        <EditorSkeleton v-if="status === 'pending' && !report" variant="rows" />

        <p v-else-if="report && !report.rows.length" class="tm-paynet__empty">{{ t('cms.paynet.empty') }}</p>

        <div v-else-if="report" class="tm-paynet__table-wrap">
            <table class="tm-paynet__table">
                <thead>
                    <tr>
                        <th scope="col">{{ t('cms.paynet.columns.time') }}</th>
                        <th scope="col">{{ t('cms.paynet.columns.paynet') }}</th>
                        <th scope="col">{{ t('cms.paynet.columns.ours') }}</th>
                        <th scope="col">{{ t('cms.paynet.columns.order') }}</th>
                        <th scope="col" class="is-amount">{{ t('cms.paynet.columns.amount') }}</th>
                        <th scope="col">{{ t('cms.paynet.columns.state') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in report.rows" :key="row.uuid" :class="{ 'is-cancelled': row.state === 'cancelled' }">
                        <td class="is-mono">{{ stamp(row.performed_at) }}</td>
                        <td class="is-mono">{{ row.paynet_id }}</td>
                        <td class="is-mono">{{ row.provider_trn_id }}</td>
                        <td><NuxtLink :to="localePath(`/app/orders/${row.order.uuid}`)" class="tm-paynet__order">{{ row.order.ref }}</NuxtLink></td>
                        <td class="is-amount">{{ sum(row.amount_uzs) }}</td>
                        <td>
                            <span class="tm-paynet__state" :class="`is-${row.state}`">{{ t(`cms.paynet.states.${row.state}`) }}</span>
                            <small v-if="row.cancelled_at" class="tm-paynet__when">{{ stamp(row.cancelled_at) }}</small>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <section v-if="report" class="tm-paynet__setup">
            <h2 class="tm-paynet__setup-title">{{ t('cms.paynet.setup') }}</h2>
            <dl>
                <div><dt>{{ t('cms.paynet.service') }}</dt><dd>{{ report.service }}</dd></div>
                <div><dt>service_id</dt><dd class="is-mono">{{ report.service_id }}</dd></div>
                <div><dt>{{ t('cms.paynet.field') }}</dt><dd class="is-mono">{{ report.field }}</dd></div>
            </dl>
        </section>
    </div>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import { PAYNET_PERIODS, usePaynet } from './Paynet.hooks'

const { t, locale } = useI18n()
const localePath = useLocalePath()

const { period, from, to, pick, report, status } = usePaynet()

const periodItems = computed(() => PAYNET_PERIODS.map(value => ({ value, label: t(`cms.paynet.periods.${value}`) })))

const sum = (value: number) => `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }).format(value)} ${t('cms.finance.sum')}`

const stamp = (iso: string) => new Intl.DateTimeFormat(locale.value, {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent',
}).format(new Date(iso))

useSeoMeta({ title: () => t('cms.paynet.title'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_paynet.scss';
</style>
