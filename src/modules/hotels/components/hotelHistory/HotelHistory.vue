<template>
    <section class="tm-hotel-history">
        <EditorSkeleton v-if="status === 'pending' && !events.length" variant="rows" />

        <p v-else-if="!events.length" class="tm-hotel-history__empty">{{ t('cms.hotels.history.empty') }}</p>

        <ol v-else class="tm-hotel-history__list">
            <li v-for="event in events" :key="event.id" class="tm-hotel-history__item" :class="`is-${event.kind}`">
                <span class="tm-hotel-history__dot" aria-hidden="true" />
                <div class="tm-hotel-history__head">
                    <span class="tm-hotel-history__what">{{ t(`cms.hotels.history.kinds.${event.kind}`) }}</span>
                    <span class="tm-hotel-history__who">{{ event.actor?.name || t('cms.hotels.history.system') }}</span>
                    <time class="tm-hotel-history__at" :datetime="event.at">{{ when(event.at) }}</time>
                </div>

                <p v-if="event.supplier" class="tm-hotel-history__supplier">
                    <span class="tm-hotel-history__operator">{{ event.supplier.operator }}</span>
                    {{ event.supplier.name }}
                    <span class="tm-hotel-history__code">#{{ event.supplier.code }}</span>
                </p>

                <dl v-if="linesOf(event).length" class="tm-hotel-history__changes">
                    <div v-for="line in linesOf(event)" :key="line.field">
                        <dt>{{ fieldLabel(line.field) }}</dt>
                        <dd>{{ line.text }}</dd>
                    </div>
                </dl>
            </li>
        </ol>
    </section>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import { useHotelsRepository } from '~/modules/hotels/repositories'
import type { IHotelChange, IHotelEvent } from '~/modules/hotels/contracts/hotels'
import { formatDate } from '~/shared/helpers/format-date'
import type { IHistoryLine, IHotelHistoryProps } from './HotelHistory.d'
import { FIELD_ORDER, NUMBER_FIELDS, TEXT_FIELDS, amenityDiff, clip, fieldLabelKey, listDiff, photoCounts, textParts } from './HotelHistory.config'

const props = defineProps<IHotelHistoryProps>()

const { t, locale } = useI18n()
const repository = useHotelsRepository()

const { data, status } = useAsyncData(
    () => `cms:hotel-history:${props.hotelId}`,
    () => repository.history(props.hotelId),
    { default: () => [] as IHotelEvent[], watch: [() => props.version] },
)

const events = computed(() => data.value ?? [])

const when = (value: string) => formatDate(value, locale.value, {
    day: 'numeric',
    month: 'short',
    year: new Date(value).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
    hour: '2-digit',
    minute: '2-digit',
})

const fieldLabel = (field: string) => t(fieldLabelKey(field))

const empty = '—'

const arrow = (from: string, to: string) => `${from || empty} → ${to || empty}`

const textOf = (value: unknown) => clip(String(value ?? '').trim())

function valueOf(field: string, value: unknown): string {
    if (value === null || value === undefined || value === '') return ''

    switch (field) {
        case 'stars':
            return `${value}★`
        case 'kind':
            return t(`cms.hotels.kinds.${value}`)
        case 'country':
            return props.countries.find(item => item.slug === value)?.label ?? String(value)
        case 'beachLine':
            return value === 'none' ? t('hotel.beach.none') : t('hotel.beach.line', { n: String(value) })
        case 'beachType':
            return t(`hotel.beach.types.${value}`)
        default:
            return textOf(value)
    }
}

const joinAddedRemoved = (added: string[], removed: string[]) =>
    [added.length ? `+ ${added.join(', ')}` : '', removed.length ? `− ${removed.join(', ')}` : ''].filter(Boolean).join('  ')

function lineOf(field: string, change: IHotelChange): string {
    if ((TEXT_FIELDS as readonly string[]).includes(field) || (NUMBER_FIELDS as readonly string[]).includes(field)) {
        return arrow(textOf(change.from), textOf(change.to))
    }

    switch (field) {
        case 'stars':
            return arrow(valueOf(field, change.from) || t('cms.hotels.fields.noStars'), valueOf(field, change.to) || t('cms.hotels.fields.noStars'))
        case 'kind':
        case 'country':
        case 'beachLine':
        case 'beachType':
            return arrow(valueOf(field, change.from), valueOf(field, change.to))
        case 'altNames': {
            const { added, removed } = listDiff(change)

            return joinAddedRemoved(added, removed)
        }
        case 'suitsFor': {
            const { added, removed } = listDiff(change)

            return joinAddedRemoved(added.map(key => t(`hotel.suits.${key}`)), removed.map(key => t(`hotel.suits.${key}`)))
        }
        case 'topAmenities': {
            const { added, removed } = listDiff(change)

            return joinAddedRemoved(added.map(key => t(`hotel.amenity.${key}`)), removed.map(key => t(`hotel.amenity.${key}`)))
        }
        case 'amenities': {
            const { added, removed, changed } = amenityDiff(change)
            const parts = joinAddedRemoved(added.map(key => t(`hotel.amenity.${key}`)), removed.map(key => t(`hotel.amenity.${key}`)))
            const edited = changed.length ? t('cms.hotels.history.amenityValues', { list: changed.map(key => t(`hotel.amenity.${key}`)).join(', ') }) : ''

            return [parts, edited].filter(Boolean).join('  ')
        }
        case 'photos': {
            const counts = photoCounts(change)
            const moves = [counts.added ? `+${counts.added}` : '', counts.removed ? `−${counts.removed}` : ''].filter(Boolean).join(' ')

            return moves ? `${moves} · ${t('cms.hotels.history.photoCount', { from: counts.from, to: counts.to })}` : t('cms.hotels.history.photosEdited')
        }
        case 'texts':
            return textParts(change).map(item => `${item.locale.toUpperCase()} · ${t(`cms.hotels.fields.${item.part}`)}`).join(', ')
        default:
            return ''
    }
}

function linesOf(event: IHotelEvent): IHistoryLine[] {
    const lines: IHistoryLine[] = []
    const changes = event.changes

    for (const field of FIELD_ORDER) {
        if (field === 'point') {
            if (changes.lat || changes.lng) lines.push({ field, text: t('cms.hotels.history.pointMoved') })

            continue
        }

        const change = changes[field]

        if (!change) continue

        const text = lineOf(field, change)

        if (text) lines.push({ field, text })
    }

    return lines
}
</script>

<style lang="scss">
@use './_hotel-history.scss';
</style>
