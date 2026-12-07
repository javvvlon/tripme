<template>
    <div class="tm-offer container">
        <div class="tm-offer__bar">
            <button type="button" class="tm-offer__back" @click="back">
                <Icon name="chevron-left" :size="16" />{{ t('offerPage.back') }}
            </button>
            <Button v-if="current" size="sm" variant="ghost" icon="link" @click="share">{{ t('offerPage.share') }}</Button>
        </div>

        <HotelGallery v-if="current && state !== 'gone' && galleryPhotos.length" :photos="galleryPhotos" :name="current.displayName()" class="tm-offer__photos" />
        <div v-else-if="current && state !== 'gone'" class="tm-offer__gallery" :style="tones" aria-hidden="true">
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
                        <span v-if="current.stars()" class="tm-offer__stars" :aria-label="t('common.rating', { value: current.stars(), max: 5 })">{{ '★'.repeat(current.stars()) }}</span>
                        <span v-if="current.location()" class="tm-offer__place"><Icon name="pin" :size="14" />{{ current.location() }}</span>
                    </p>
                    <h1 class="tm-offer__title">{{ current.displayName() }}</h1>
                    <p class="tm-offer__route">{{ t('offerPage.route', { from: cityName, to: countryName }) }}</p>
                    <p class="tm-offer__stay">{{ t('offerPage.stay', { dates, nights, guests }) }}</p>
                </section>

                <section v-if="hotelCard" class="tm-offer__card" :aria-label="t('offerPage.aboutHotel')">
                    <h2 class="tm-offer__subtitle">{{ t('offerPage.aboutHotel') }}</h2>
                    <HotelAbout :hotel="hotelCard.about" />
                </section>

                <section v-if="isPackage" class="tm-offer__card" :aria-label="t('offerPage.flight')">
                    <h2 class="tm-offer__subtitle">{{ t('offerPage.flight') }}</h2>
                    <div class="tm-offer__legs">
                        <div v-for="leg in legs" :key="leg.key" class="tm-offer__leg">
                            <span class="tm-offer__leg-label">{{ leg.label }}</span>
                            <template v-if="leg.flights.length">
                                <div v-for="flight in leg.flights" :key="`${flight.number}-${flight.departTime}`" class="tm-offer__flight">
                                    <span class="tm-offer__flight-times">
                                        <strong>{{ flight.departTime }}</strong>&nbsp;{{ flight.departAirport }}<span class="tm-offer__arrow" aria-hidden="true">→</span><strong>{{ flight.arriveTime }}</strong>&nbsp;{{ flight.arriveAirport }}
                                        <sup v-if="flight.nextDay" class="tm-offer__next-day">{{ t('offerPage.nextDay') }}</sup>
                                    </span>
                                    <span class="tm-offer__flight-line">{{ [flight.airline, flight.number, flight.aircraft].filter(Boolean).join(' · ') }}</span>
                                    <span class="tm-offer__tags">
                                        <span v-if="flight.seats" class="tm-offer__tag" :class="`is-${flight.seats}`">{{ t(`offerPage.seat.${flight.seats}`) }}</span>
                                        <span v-if="flight.baggageKg" class="tm-offer__tag is-good">{{ t('offerPage.baggage', { kg: flight.baggageKg }) }}</span>
                                        <span v-if="flight.handLuggageKg" class="tm-offer__tag">{{ t('offerPage.handLuggage', { kg: flight.handLuggageKg }) }}</span>
                                    </span>
                                </div>
                                <span v-if="leg.flights.length > 1" class="tm-offer__note">{{ t('offerPage.flightOptions') }}</span>
                            </template>
                            <template v-else>
                                <strong class="tm-offer__leg-route">{{ leg.route }}</strong>
                                <span v-if="leg.time" class="tm-offer__note">{{ t('offerPage.departAt', { time: leg.time }) }}</span>
                            </template>
                        </div>
                    </div>
                    <template v-if="!hasFlights">
                        <p class="tm-offer__seats" :class="{ 'is-request': current.get('availability') !== 'available' }">
                            <Icon :name="current.get('availability') === 'available' ? 'check' : 'clock'" :size="15" />
                            {{ current.get('availability') === 'available' ? t('offerPage.seats') : t('offerPage.seatsRequest') }}
                        </p>
                        <p class="tm-offer__note">{{ detailsLoading ? t('offerPage.detailsLoading') : t('offerPage.flightNote') }}</p>
                    </template>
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
                        <li v-if="isPackage && !includedItems"><Icon name="check" :size="15" />{{ t('offerPage.incFlight') }}</li>
                        <li><Icon name="check" :size="15" />{{ t('offerPage.incStay', { nights }) }}</li>
                        <li v-if="mealLabel(current)"><Icon name="check" :size="15" />{{ t('offerPage.incMeal', { meal: mealLabel(current) }) }}</li>
                        <li v-if="current.get('roomName')"><Icon name="bed" :size="15" />{{ current.get('roomName') }}</li>
                        <li v-for="item in includedItems ?? []" :key="item"><Icon name="check" :size="15" />{{ item }}</li>
                    </ul>
                    <p v-if="noInsurance" class="tm-offer__note">{{ t('offerPage.noInsurance') }}</p>
                    <p class="tm-offer__terms" :class="{ 'is-warning': current.get('refundable') === false }">
                        {{ current.get('refundable') === false ? t('offerPage.refundNo') : t('offerPage.refundTerms') }}
                    </p>
                </section>

                <section v-if="extras.length" class="tm-offer__card" :aria-label="t('offerPage.extras')">
                    <h2 class="tm-offer__subtitle">{{ t('offerPage.extras') }}</h2>
                    <ul class="tm-offer__extras">
                        <li v-for="extra in shownExtras" :key="extra.id">
                            <label class="tm-offer__extra">
                                <input type="checkbox" :checked="picked.includes(extra.id)" @change="toggleExtra(extra.id)">
                                <span class="tm-offer__extra-main">
                                    <span class="tm-offer__extra-title">{{ extra.title }}</span>
                                    <span class="tm-offer__extra-meta">{{ [extra.group, extraDate(extra)].filter(Boolean).join(' · ') }}</span>
                                </span>
                                <span class="tm-offer__extra-price">{{ extraPrice(extra) }}</span>
                            </label>
                        </li>
                    </ul>
                    <button v-if="extras.length > shownExtras.length" type="button" class="tm-offer__more" @click="allExtras = true">{{ t('offerPage.extrasMore', { n: extras.length }) }}</button>
                    <p class="tm-offer__note">{{ t('offerPage.extrasNote') }}</p>
                </section>
            </div>

            <aside class="tm-offer__price" :aria-label="t('offerPage.cta')">
                <p v-if="replacedNote" class="tm-offer__changed">{{ replacedNote }}</p>
                <p v-else-if="oldPrice" class="tm-offer__changed">{{ t('offerPage.changed') }}</p>
                <span class="tm-offer__price-label">{{ t('offerPage.total', { nights, guests }) }}</span>
                <span v-if="oldPrice" class="tm-offer__price-old">{{ oldPrice }}</span>
                <strong class="tm-offer__price-value">{{ price }}</strong>
                <span v-if="perPerson" class="tm-offer__price-per">{{ perPerson }}</span>
                <span v-if="extrasPrice" class="tm-offer__price-extras">{{ extrasPrice }}</span>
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
                    <small v-if="replaced" class="is-changed">{{ t('offerPage.replacedShort') }}</small>
                    <small v-else-if="oldPrice" class="is-changed">{{ t('offerPage.changedShort') }}</small>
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
import HotelGallery from '~/shared/components/hotelGallery/HotelGallery.vue'
import HotelAbout from '~/shared/components/hotelAbout/HotelAbout.vue'
import { useOfferPage } from './Offer.hooks'

const { t } = useI18n()

const {
  loading, refresh, state, current, rooms, meals, choose, isPackage,
  tones, cityName, countryName, guests, nights, dates, departure, returning,
  price, oldPrice, replaced, replacedNote, perPerson, checkedTime, searchLink, back, share,
  trip, summary, asking, sending, sent, request, done, mealLabel, isStaff,
  detailsLoading, legs, hasFlights, includedItems, noInsurance,
  extras, picked, toggleExtra, extrasPrice, extraDate, extraPrice, shownExtras, allExtras,
  hotelCard, galleryPhotos,
} = useOfferPage()
</script>

<style lang="scss">
@use './_offer.scss';
</style>
