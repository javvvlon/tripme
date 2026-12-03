<template>
    <div class="tm-offer container">
        <div class="tm-offer__bar">
            <button type="button" class="tm-offer__back" @click="back">
                <Icon name="chevron-left" :size="16" />{{ t('offerPage.back') }}
            </button>
            <Button v-if="current" size="sm" variant="ghost" icon="link" @click="share">{{ t('offerPage.share') }}</Button>
        </div>

        <div v-if="current && state !== 'gone'" class="tm-offer__gallery" :style="tones" aria-hidden="true">
            <span class="tm-offer__tile is-main" />
            <span class="tm-offer__tile is-room" />
            <span class="tm-offer__tile is-view" />
        </div>

        <div v-if="loading" class="tm-offer__status" role="status" aria-live="polite">
            <Spinner :size="22" />
            <p>{{ t('offerPage.loading') }}</p>
        </div>

        <div v-else-if="current && state !== 'gone'" class="tm-offer__grid">
            <div class="tm-offer__main">
                <section class="tm-offer__card tm-offer__hotel">
                    <p class="tm-offer__meta">
                        <span v-if="current.stars()" class="tm-offer__stars" :aria-label="t('results.starsLabel', { n: current.stars() })">{{ '★'.repeat(current.stars()) }}</span>
                        <span v-if="current.location()" class="tm-offer__place"><Icon name="pin" :size="14" />{{ current.location() }}</span>
                    </p>
                    <h1 class="tm-offer__title">{{ current.displayName() }}</h1>
                    <p class="tm-offer__route">{{ t('offerPage.route', { from: cityName, to: countryName }) }}</p>
                    <p class="tm-offer__stay">{{ t('offerPage.stay', { dates, nights, guests }) }}</p>
                </section>

                <section v-if="isPackage" class="tm-offer__card" :aria-label="t('offerPage.flight')">
                    <h2 class="tm-offer__subtitle">{{ t('offerPage.flight') }}</h2>
                    <div class="tm-offer__legs">
                        <div class="tm-offer__leg">
                            <span class="tm-offer__leg-label">{{ t('offerPage.there') }} · {{ departure }}</span>
                            <strong class="tm-offer__leg-route">{{ cityName }} → {{ countryName }}</strong>
                        </div>
                        <div class="tm-offer__leg">
                            <span class="tm-offer__leg-label">{{ t('offerPage.return') }} · {{ returning }}</span>
                            <strong class="tm-offer__leg-route">{{ countryName }} → {{ cityName }}</strong>
                        </div>
                    </div>
                    <p class="tm-offer__seats" :class="{ 'is-request': current.get('availability') !== 'available' }">
                        <Icon :name="current.get('availability') === 'available' ? 'check' : 'clock'" :size="15" />
                        {{ current.get('availability') === 'available' ? t('offerPage.seats') : t('offerPage.seatsRequest') }}
                    </p>
                    <p class="tm-offer__note">{{ t('offerPage.flightNote') }}</p>
                </section>

                <section v-if="rooms.length > 1 || meals.length > 1" class="tm-offer__card">
                    <h2 class="tm-offer__subtitle">{{ t('offerPage.roomMeal') }}</h2>

                    <fieldset v-if="rooms.length > 1" class="tm-offer__choices">
                        <legend class="tm-offer__legend">{{ t('offerPage.room') }}</legend>
                        <label v-for="room in rooms" :key="room.key" class="tm-offer__choice" :class="{ 'is-active': room.active }">
                            <input type="radio" name="offer-room" :checked="room.active" @change="choose(room.id)">
                            <span class="tm-offer__choice-name">{{ room.label }}</span>
                            <span class="tm-offer__choice-delta">{{ room.delta }}</span>
                        </label>
                    </fieldset>

                    <fieldset v-if="meals.length > 1" class="tm-offer__choices is-pills">
                        <legend class="tm-offer__legend">{{ t('offerPage.meal') }}</legend>
                        <label v-for="meal in meals" :key="meal.key" class="tm-offer__pill" :class="{ 'is-active': meal.active }">
                            <input type="radio" name="offer-meal" :checked="meal.active" @change="choose(meal.id)">
                            <span>{{ meal.label }}</span>
                            <small v-if="!meal.active && meal.delta">{{ meal.delta }}</small>
                        </label>
                    </fieldset>
                </section>

                <section class="tm-offer__card">
                    <h2 class="tm-offer__subtitle">{{ t('offerPage.included') }}</h2>
                    <ul class="tm-offer__included">
                        <li v-if="isPackage"><Icon name="check" :size="15" />{{ t('offerPage.incFlight') }}</li>
                        <li><Icon name="check" :size="15" />{{ t('offerPage.incStay', { nights }) }}</li>
                        <li v-if="mealLabel(current)"><Icon name="check" :size="15" />{{ t('offerPage.incMeal', { meal: mealLabel(current) }) }}</li>
                        <li v-if="current.get('roomName')"><Icon name="bed" :size="15" />{{ current.get('roomName') }}</li>
                    </ul>
                    <p class="tm-offer__terms" :class="{ 'is-warning': current.get('refundable') === false }">
                        {{ current.get('refundable') === false ? t('offerPage.refundNo') : t('offerPage.refundTerms') }}
                    </p>
                </section>
            </div>

            <aside class="tm-offer__price" :aria-label="t('offerPage.cta')">
                <p v-if="oldPrice" class="tm-offer__changed">{{ t('offerPage.changed') }}</p>
                <span class="tm-offer__price-label">{{ t('offerPage.total', { nights, guests }) }}</span>
                <span v-if="oldPrice" class="tm-offer__price-old">{{ oldPrice }}</span>
                <strong class="tm-offer__price-value">{{ price }}</strong>
                <span v-if="perPerson" class="tm-offer__price-per">{{ perPerson }}</span>
                <span v-if="checkedTime" class="tm-offer__checked"><Icon name="check" :size="14" />{{ t('offerPage.checked', { time: checkedTime }) }}</span>
                <ClientOnly>
                    <Button
                        class="tm-offer__cta"
                        :variant="sent ? 'secondary' : 'primary'"
                        :icon="sent ? 'check' : undefined"
                        :icon-right="sent ? undefined : 'arrow-right'"
                        :disabled="sending || sent"
                        @click="request"
                    >
                        {{ sent ? t('lead.sentShort') : sending ? t('lead.sending') : t('offerPage.cta') }}
                    </Button>
                </ClientOnly>
                <span class="tm-offer__cta-note">{{ t('offerPage.ctaNote') }}</span>
                <Button
                    v-if="isStaff && current.canBook()"
                    variant="ghost"
                    size="sm"
                    :href="current.get('bookingUrl')!"
                    target="_blank"
                    rel="noopener noreferrer"
                    icon-right="arrow-up-right"
                >
                    {{ t('results.bookAtOperator') }}
                </Button>
            </aside>

            <div class="tm-offer__dock">
                <span class="tm-offer__dock-price">
                    <strong>{{ price }}</strong>
                    <small v-if="oldPrice" class="is-changed">{{ t('offerPage.changedShort') }}</small>
                    <small v-else>{{ nights }}, {{ guests }}</small>
                </span>
                <ClientOnly>
                    <Button
                        :variant="sent ? 'secondary' : 'primary'"
                        :icon="sent ? 'check' : undefined"
                        :disabled="sending || sent"
                        @click="request"
                    >
                        {{ sent ? t('lead.sentShort') : sending ? t('lead.sending') : t('offerPage.ctaShort') }}
                    </Button>
                </ClientOnly>
            </div>
        </div>

        <div v-else-if="state === 'gone'" class="tm-offer__card tm-offer__empty">
            <span class="tm-offer__empty-icon" aria-hidden="true"><Icon name="close" :size="22" /></span>
            <h1 class="tm-offer__subtitle">{{ t('offerPage.goneTitle') }}</h1>
            <p>{{ t('offerPage.goneText') }}</p>
            <Button :to="searchLink" icon-right="arrow-right">{{ t('offerPage.goneCta') }}</Button>
        </div>

        <div v-else class="tm-offer__card tm-offer__empty">
            <span class="tm-offer__empty-icon" aria-hidden="true"><Icon name="clock" :size="22" /></span>
            <h1 class="tm-offer__subtitle">{{ t('offerPage.unknownTitle') }}</h1>
            <p>{{ t('offerPage.unknownText') }}</p>
            <Button variant="secondary" @click="refresh()">{{ t('offerPage.retry') }}</Button>
        </div>

        <ClientOnly>
            <LeadModal v-if="trip" v-model="asking" :trip="trip" :summary="summary" @sent="done" />
        </ClientOnly>
    </div>
</template>

<script setup lang="ts">
import LeadModal from '~/modules/leads/components/leadModal/LeadModal.vue'
import Button from '~/shared/components/button/Button.vue'
import Icon from '~/shared/components/icon/Icon.vue'
import Spinner from '~/shared/components/spinner/Spinner.vue'
import { useOfferPage } from './Offer.hooks'

const { t } = useI18n()

const {
  loading, refresh, state, current, rooms, meals, choose, isPackage,
  tones, cityName, countryName, guests, nights, dates, departure, returning,
  price, oldPrice, perPerson, checkedTime, searchLink, back, share,
  trip, summary, asking, sending, sent, request, done, mealLabel, isStaff,
} = useOfferPage()
</script>

<style lang="scss">
@use './_offer.scss';
</style>
