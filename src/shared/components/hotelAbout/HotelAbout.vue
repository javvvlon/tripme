<template>
    <div class="tm-hotel-about" :class="{ 'is-compact': compact }">
        <p v-if="hotel.short" class="tm-hotel-about__lead">{{ hotel.short }}</p>

        <ul v-if="top.length" class="tm-hotel-about__top">
            <li v-for="item in top" :key="item.key"><Icon name="check" :size="14" />{{ item.label }}</li>
        </ul>

        <dl v-if="facts.length" class="tm-hotel-about__facts">
            <div v-for="fact in facts" :key="fact.key">
                <dt>{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
            </div>
        </dl>

        <p v-if="hotel.suitsFor.length" class="tm-hotel-about__suits">
            <span class="tm-hotel-about__suits-label">{{ t('hotel.suitsLabel') }}</span>
            {{ hotel.suitsFor.map(key => t(`hotel.suits.${key}`)).join(', ') }}
        </p>

        <div v-if="paragraphs.length && !compact" class="tm-hotel-about__text">
            <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
        </div>

        <details v-if="groups.length && !compact" class="tm-hotel-about__all">
            <summary>{{ t('hotel.allAmenities', { n: Object.keys(hotel.amenities).length }) }}</summary>
            <div class="tm-hotel-about__groups">
                <section v-for="group in groups" :key="group.key">
                    <h4>{{ t(`hotel.groups.${group.key}`) }}</h4>
                    <ul>
                        <li v-for="item in group.items" :key="item.key">{{ item.label }}</li>
                    </ul>
                </section>
            </div>
        </details>
    </div>
</template>

<script setup lang="ts">
import type { HotelAmenityValue, IHotelAboutProps } from './HotelAbout.d'
import { AMENITY_GROUP_OF } from './HotelAbout.config'

const props = defineProps<IHotelAboutProps>()

const { t } = useI18n()

const labelOf = (key: string, value: HotelAmenityValue): string => {
    const name = t(`hotel.amenity.${key}`)

    return value === true ? name : `${name} · ${value}`
}

const top = computed(() => props.hotel.topAmenities
    .filter(key => key in props.hotel.amenities)
    .map(key => ({ key, label: labelOf(key, props.hotel.amenities[key]!) })))

const facts = computed(() => {
    const hotel = props.hotel
    const list: Array<{ key: string, label: string, value: string }> = []

    if (hotel.beachLine) {
        const beach = [
            hotel.beachLine === 'none' ? t('hotel.beach.none') : t('hotel.beach.line', { n: hotel.beachLine }),
            hotel.beachType ? t(`hotel.beach.types.${hotel.beachType}`) : '',
            hotel.beachM ? t('hotel.beach.meters', { n: hotel.beachM }) : '',
        ].filter(Boolean).join(' · ')

        list.push({ key: 'beach', label: t('hotel.facts.beach'), value: beach })
    }

    if (hotel.airportKm || hotel.transferMin) {
        list.push({
            key: 'airport',
            label: hotel.airport ? t('hotel.facts.airportNamed', { code: hotel.airport }) : t('hotel.facts.airport'),
            value: [hotel.airportKm ? t('hotel.km', { n: hotel.airportKm }) : '', hotel.transferMin ? t('hotel.minutes', { n: hotel.transferMin }) : ''].filter(Boolean).join(' · '),
        })
    }

    if (hotel.checkIn || hotel.checkOut) {
        list.push({ key: 'times', label: t('hotel.facts.times'), value: [hotel.checkIn && t('hotel.checkIn', { time: hotel.checkIn }), hotel.checkOut && t('hotel.checkOut', { time: hotel.checkOut })].filter(Boolean).join(' · ') })
    }

    if (hotel.renovatedYear || hotel.openedYear) {
        list.push({ key: 'years', label: hotel.renovatedYear ? t('hotel.facts.renovated') : t('hotel.facts.opened'), value: String(hotel.renovatedYear ?? hotel.openedYear) })
    }

    return list
})

const paragraphs = computed(() => props.hotel.about.split(/\n{2,}|\n/).map(item => item.trim()).filter(Boolean))

const groups = computed(() => {
    const byGroup = new Map<string, Array<{ key: string, label: string }>>()

    for (const [key, value] of Object.entries(props.hotel.amenities)) {
        const group = AMENITY_GROUP_OF[key] ?? 'service'

        byGroup.set(group, [...(byGroup.get(group) ?? []), { key, label: labelOf(key, value) }])
    }

    return ['water', 'kids', 'wellness', 'service'].filter(key => byGroup.has(key)).map(key => ({ key, items: byGroup.get(key)! }))
})
</script>

<style lang="scss">
@use './_hotel-about.scss';
</style>
