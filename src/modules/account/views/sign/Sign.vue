<template>
    <div class="tm-sign">
        <header class="tm-sign__bar">
            <NuxtLink :to="localePath('/')" class="tm-sign__logo" aria-label="TripMe"><Logo :width="132" /></NuxtLink>
            <ol class="tm-sign__steps">
                <li>{{ t('account.sign.steps.tour') }}</li>
                <li>{{ t('account.sign.steps.travellers') }}</li>
                <li class="is-current" aria-current="step">{{ t('account.sign.steps.sign') }}</li>
                <li>{{ t('account.sign.steps.pay') }}</li>
            </ol>
        </header>

        <div v-if="loading" class="tm-sign__state"><Spinner /></div>

        <section v-else-if="missing || !view" class="tm-sign__empty">
            <h1 class="tm-sign__empty-title">{{ t('account.order.missingTitle') }}</h1>
            <Button :to="localePath('/account')" variant="secondary">{{ t('account.sign.toOrders') }}</Button>
        </section>

        <section v-else-if="view.state === 'none' || !view.signature || !snapshot" class="tm-sign__empty">
            <h1 class="tm-sign__empty-title">{{ t('account.sign.none.title') }}</h1>
            <p class="tm-sign__empty-text">{{ t('account.sign.none.text') }}</p>
            <Button :to="orderLink" variant="secondary">{{ t('account.sign.toOrder') }}</Button>
        </section>

        <section v-else-if="view.state === 'changed'" class="tm-sign__empty">
            <h1 class="tm-sign__empty-title">{{ t('account.sign.updating.title') }}</h1>
            <p class="tm-sign__empty-text">{{ t('account.sign.updating.text') }}</p>
            <Button :to="orderLink" variant="secondary">{{ t('account.sign.toOrder') }}</Button>
        </section>

        <main v-else class="tm-sign__main">
            <section class="tm-sign__card">
                <template v-if="view.state === 'signed' && view.signed">
                    <div class="tm-sign__done">
                        <span class="tm-sign__done-mark"><Icon name="check" :size="18" :stroke="2.4" /></span>
                        <h1 class="tm-sign__title">{{ t('account.sign.signed.title') }}</h1>
                    </div>
                    <p class="tm-sign__muted">{{ t('account.sign.signed.when', { at: stamp(view.signed.at), phone: view.phone }) }}</p>

                    <button
                        v-if="view.signed.document_id"
                        type="button" class="tm-sign__pdf"
                        :aria-busy="opening === view.signed.document_id ? 'true' : undefined"
                        @click="openDocument(view.signed.document_id)"
                    >
                        <span class="tm-sign__pdf-badge">PDF</span>
                        <span class="tm-sign__pdf-text">
                            <strong>{{ t('account.sign.signed.sheet') }}</strong>
                            <span>{{ t('account.sign.signed.sheetSub', { ref: snapshot.order.ref }) }}</span>
                        </span>
                    </button>
                    <p class="tm-sign__muted">{{ t('account.sign.signed.inDocuments') }}</p>

                    <Button v-if="view.signature.deposit_uzs" :to="orderLink" class="tm-sign__cta">
                        {{ t('account.sign.signed.pay', { amount: sum(view.signature.deposit_uzs) }) }}
                    </Button>
                </template>

                <template v-else>
                    <h1 class="tm-sign__title">{{ t('account.sign.title') }}</h1>

                    <div v-if="changes.length" class="tm-sign__changed" role="status">
                        <Icon name="bell" :size="20" class="tm-sign__changed-icon" />
                        <div class="tm-sign__changed-body">
                            <strong>{{ t('account.sign.changed.title') }}</strong>
                            <span>{{ t('account.sign.changed.text') }}</span>
                            <dl class="tm-sign__diff">
                                <dt />
                                <dd class="is-head">{{ t('account.sign.changed.before') }}</dd>
                                <dd class="is-head">{{ t('account.sign.changed.after') }}</dd>
                                <template v-for="row in changes" :key="row.key">
                                    <dt>{{ t(`account.sign.changed.fields.${row.key}`) }}</dt>
                                    <template v-if="row.before || row.after">
                                        <dd class="is-old">{{ row.before }}</dd>
                                        <dd class="is-new">{{ row.after }}</dd>
                                    </template>
                                    <dd v-else class="is-wide">{{ t('account.sign.changed.updated') }}</dd>
                                </template>
                            </dl>
                        </div>
                    </div>

                    <div class="tm-sign__block">
                        <span class="tm-sign__label">{{ t('account.sign.tour') }}</span>
                        <strong class="tm-sign__strong">{{ [snapshot.trip.country, snapshot.trip.hotel].filter(Boolean).join(' · ') }}</strong>
                        <span class="tm-sign__muted">{{ tripLine }}</span>
                        <ul v-if="snapshot.services.length" class="tm-sign__services">
                            <li v-for="(service, i) in snapshot.services" :key="i">
                                <Icon name="check" :size="16" :stroke="2.2" class="tm-sign__tick" />
                                <span>{{ service.title }}<template v-if="service.start && service.start !== snapshot.trip.check_in"> · {{ days(service.start, service.end) }}</template></span>
                            </li>
                        </ul>
                    </div>

                    <div class="tm-sign__block">
                        <span class="tm-sign__label">{{ t('account.sign.travellers.title') }}</span>
                        <span class="tm-sign__muted">{{ t('account.sign.travellers.hint') }}</span>
                        <div class="tm-sign__table-wrap">
                            <table class="tm-sign__table">
                                <thead>
                                    <tr>
                                        <th scope="col">{{ t('account.sign.travellers.name') }}</th>
                                        <th scope="col">{{ t('account.sign.travellers.birth') }}</th>
                                        <th scope="col">{{ t('account.sign.travellers.passport') }}</th>
                                        <th scope="col">{{ t('account.sign.travellers.until') }}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="(traveller, i) in snapshot.travellers" :key="i">
                                        <th scope="row">{{ traveller.last_name }} {{ traveller.first_name }}</th>
                                        <td>{{ dotted(traveller.birth_date) }}</td>
                                        <td>{{ traveller.passport_number }}</td>
                                        <td>{{ dotted(traveller.passport_expires_at) }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <span class="tm-sign__foot">
                            <span class="tm-sign__ok">{{ t('account.sign.travellers.valid') }}</span>
                            <NuxtLink :to="localePath('/account/messages')">{{ t('account.sign.travellers.mistake') }}</NuxtLink>
                        </span>
                    </div>

                    <div class="tm-sign__block">
                        <span class="tm-sign__label">{{ t('account.sign.terms') }}</span>
                        <p class="tm-sign__terms">{{ snapshot.cancellation_terms }}</p>
                    </div>

                    <template v-if="exhausted">
                        <div class="tm-sign__entry">
                            <strong class="tm-sign__subtitle">{{ t('account.sign.locked.title') }}</strong>
                            <span class="tm-sign__muted">{{ lockIn ? t('account.sign.locked.wait', { time: clock(lockIn) }) : t('account.sign.locked.again') }}</span>
                            <div class="tm-sign__actions">
                                <Button :disabled="lockIn > 0 || !ready" :loading="busy" @click="getCode">{{ t('account.sign.locked.newCode') }}</Button>
                                <Button :to="localePath('/account/messages')" variant="secondary">{{ t('account.sign.locked.chat') }}</Button>
                            </div>
                        </div>
                    </template>

                    <template v-else-if="phase === 'code'">
                        <div class="tm-sign__entry">
                            <strong class="tm-sign__subtitle">{{ t('account.sign.code.title') }}</strong>
                            <span class="tm-sign__muted">{{ t('account.sign.code.sent', { phone: view.phone }) }}</span>
                            <CodeInput
                                v-model="code"
                                :label="t('account.sign.code.label')"
                                :invalid="Boolean(error)"
                                :disabled="busy"
                                :describedby="error ? errorId : undefined"
                                @complete="submit"
                            />
                            <p v-if="error" :id="errorId" class="tm-sign__error" role="alert">{{ error }}</p>
                            <span class="tm-sign__meta">
                                <button v-if="!resendIn && !lockIn" type="button" class="tm-sign__link" :disabled="busy" @click="getCode">{{ t('account.sign.code.resend') }}</button>
                                <span v-else-if="lockIn">{{ t('account.sign.locked.wait', { time: clock(lockIn) }) }}</span>
                                <span v-else>{{ t('account.sign.code.resendIn', { time: clock(resendIn) }) }}</span>
                                <span v-if="attemptsLeft !== null">{{ t('account.sign.code.attempts', { n: attemptsLeft }) }}</span>
                            </span>
                            <Button class="tm-sign__cta" :disabled="code.length !== 6" :loading="busy" @click="submit">{{ t('account.sign.code.submit') }}</Button>
                        </div>
                    </template>

                    <template v-else>
                        <label class="tm-sign__check">
                            <input v-model="ticks.privacy" type="checkbox" class="tm-sign__box">
                            <i18n-t keypath="account.sign.consent.privacy" tag="span" scope="global">
                                <template #link><NuxtLink :to="localePath('/legal/privacy')" target="_blank" rel="noopener">{{ t('account.sign.consent.privacyLink') }}</NuxtLink></template>
                            </i18n-t>
                        </label>
                        <label class="tm-sign__check">
                            <input v-model="ticks.offer" type="checkbox" class="tm-sign__box">
                            <i18n-t keypath="account.sign.consent.offer" tag="span" scope="global">
                                <template #link><NuxtLink :to="localePath('/legal/offer')" target="_blank" rel="noopener">{{ t('account.sign.consent.offerLink') }}</NuxtLink></template>
                            </i18n-t>
                        </label>

                        <p v-if="error" class="tm-sign__error" role="alert">{{ error }}</p>
                        <p v-else-if="!legalReady" class="tm-sign__error" role="status">{{ t('account.sign.errors.legal_missing') }}</p>

                        <div class="tm-sign__go">
                            <Button :disabled="!ready || lockIn > 0" :loading="busy" @click="getCode">{{ t('account.sign.getCode') }}</Button>
                            <span class="tm-sign__muted">
                                {{ lockIn ? t('account.sign.locked.wait', { time: clock(lockIn) }) : ready ? t('account.sign.willSend', { phone: view.phone }) : t('account.sign.tickBoth', { phone: view.phone }) }}
                            </span>
                        </div>
                    </template>
                </template>
            </section>

            <aside class="tm-sign__aside">
                <div class="tm-sign__summary">
                    <span class="tm-sign__ref">{{ t('account.sign.order', { ref: snapshot.order.ref }) }}</span>
                    <strong class="tm-sign__strong">{{ snapshot.trip.hotel || snapshot.trip.country }}</strong>
                    <span class="tm-sign__muted">{{ summaryLine }}</span>
                    <span class="tm-sign__sum is-total"><span>{{ t('account.sign.total') }}</span><strong>{{ sum(view.signature.total_uzs) }}</strong></span>
                    <span v-if="snapshot.deposit_percent && view.signature.deposit_uzs" class="tm-sign__sum">
                        <span>{{ t('account.sign.deposit', { percent: snapshot.deposit_percent }) }}</span><span>{{ sum(view.signature.deposit_uzs) }}</span>
                    </span>
                    <span v-if="balance && snapshot.balance_due" class="tm-sign__sum">
                        <span>{{ t('account.sign.balance', { date: shortDate(snapshot.balance_due) }) }}</span><span>{{ sum(balance) }}</span>
                    </span>
                    <span class="tm-sign__version">{{ t('account.sign.version', { n: view.signature.version, at: stampShort(view.signature.sent_at) }) }}</span>
                </div>
            </aside>
        </main>
    </div>
</template>

<script setup lang="ts">
import Logo from '~/shared/components/logo/Logo.vue'
import Button from '~/shared/components/button/Button.vue'
import Icon from '~/shared/components/icon/Icon.vue'
import Spinner from '~/shared/components/spinner/Spinner.vue'
import CodeInput from '~/shared/components/codeInput/CodeInput.vue'
import { useSigning } from './Sign.hooks'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const errorId = useId()

const {
    orderId, view, loading, missing, snapshot, ticks, phase, code, busy, error, attemptsLeft, exhausted,
    resendIn, lockIn, ready, legalReady, balance, changes, opening,
    clock, days, shortDate, getCode, submit, openDocument,
} = useSigning()

const orderLink = computed(() => localePath(`/account/orders/${orderId.value}`))

const sum = (value: number | null | undefined): string =>
    value === null || value === undefined ? '—' : `${formatNumber(value, locale.value, { maximumFractionDigits: 0 })} ${t('cms.finance.sum')}`

const dotted = (value: string | null): string => {
    if (!value) return '—'

    const [year, month, day] = value.split('-')

    return `${day}.${month}.${year}`
}

const stamp = (value: string): string => formatDate(value, locale.value, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })

const stampShort = (value: string): string => formatDate(value, locale.value, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

const party = computed(() => {
    const trip = snapshot.value?.trip

    if (!trip) return ''

    return [
        trip.adults ? t('account.sign.adults', { n: trip.adults }, trip.adults) : '',
        trip.children ? t('account.sign.children', { n: trip.children }, trip.children) : '',
    ].filter(Boolean).join(', ')
})

const tripLine = computed(() => {
    const trip = snapshot.value?.trip

    if (!trip) return ''

    return [
        days(trip.check_in, trip.return_date),
        trip.nights ? t('account.sign.nights', { n: trip.nights }, trip.nights) : '',
        party.value,
    ].filter(Boolean).join(' · ')
})

const summaryLine = computed(() => {
    const trip = snapshot.value?.trip

    if (!trip) return ''

    return [trip.country, days(trip.check_in, trip.return_date), trip.nights ? t('account.sign.nights', { n: trip.nights }, trip.nights) : '', party.value]
        .filter(Boolean).join(' · ')
})

useSeoMeta({ title: () => t('account.sign.pageTitle'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_sign.scss';
</style>
