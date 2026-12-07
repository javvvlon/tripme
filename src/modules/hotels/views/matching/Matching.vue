<template>
    <div class="tm-hotel-matching">
        <header class="tm-hotel-matching__top">
            <div class="tm-hotel-matching__heading">
                <NuxtLink :to="localePath('/app/hotels')" class="tm-hotel-matching__back" :aria-label="t('cms.hotels.matching.back')">
                    <Icon name="chevron-left" :size="18" />
                </NuxtLink>
                <div class="tm-hotel-matching__titles">
                    <h1 class="tm-hotel-matching__title">{{ t('cms.hotels.matching.title') }}</h1>
                    <p class="tm-hotel-matching__subtitle">{{ t('cms.hotels.matching.lead') }}</p>
                </div>
            </div>
            <Tabs v-model="state" :items="stateItems" variant="segment" :aria-label="t('cms.hotels.matching.tabsLabel')" />
        </header>

        <div class="tm-hotel-matching__body">
            <aside class="tm-hotel-matching__queue">
                <div class="tm-hotel-matching__filters">
                    <SearchField
                        v-model="query"
                        :label="t('cms.hotels.matching.search')"
                        :placeholder="t('cms.hotels.matching.searchPlaceholder')"
                        icon="search"
                        clearable
                        class="tm-hotel-matching__search is-quiet-label"
                    />
                    <SelectMenu v-model="country" :options="countryOptions" class="tm-hotel-matching__country" />
                </div>
                <p class="tm-hotel-matching__count">{{ t('cms.hotels.matching.total', { n: total }) }}</p>
                <p v-show="lookupNote" class="tm-hotel-matching__lookup" aria-live="polite">{{ lookupNote }}</p>

                <EditorSkeleton v-if="status === 'pending' && !rows.length" variant="rows" />
                <p v-else-if="!rows.length" class="tm-hotel-matching__empty">
                    {{ query || country ? t('cms.hotels.matching.noMatches') : t(`cms.hotels.matching.empty.${state}`) }}
                </p>
                <ul v-else class="tm-hotel-matching__list">
                    <li v-for="row in rows" :key="row.id">
                        <button
                            type="button"
                            class="tm-hotel-matching__row"
                            :class="{ 'is-on': row.id === selectedId }"
                            :aria-current="row.id === selectedId ? 'true' : undefined"
                            @click="select(row.id)"
                        >
                            <span class="tm-hotel-matching__row-top">
                                <span class="tm-hotel-matching__operator">{{ row.operator }}</span>
                                <span v-if="row.demand" class="tm-hotel-matching__demand">{{ t('cms.hotels.matching.demand', { n: row.demand }) }}</span>
                            </span>
                            <span class="tm-hotel-matching__row-name">{{ row.name }}</span>
                            <span class="tm-hotel-matching__row-meta">
                                <span v-if="row.stars" class="tm-hotel-matching__stars">{{ '★'.repeat(row.stars) }}</span>
                                {{ [row.resort, row.countryLabel].filter(Boolean).join(', ') }}
                            </span>
                            <span v-if="row.hotel" class="tm-hotel-matching__row-link">
                                <Icon name="arrow-right" :size="12" />{{ row.hotel.name }}
                                <span v-if="row.state === 'auto' && row.score !== null" class="tm-hotel-matching__score">{{ percentOf(row.score) }}%</span>
                            </span>
                            <span v-else-if="row.best" class="tm-hotel-matching__row-link is-guess">
                                {{ t('cms.hotels.matching.looksLike', { name: row.best.name }) }}
                                <span class="tm-hotel-matching__score">{{ percentOf(row.best.score) }}%</span>
                            </span>
                        </button>
                    </li>
                </ul>

                <Pagination
                    v-if="pages > 1"
                    :page="page" :pages="pages" :total="total" :per-page="perPage"
                    @update:page="setPage" @update:per-page="setPerPage"
                />
            </aside>

            <section class="tm-hotel-matching__detail" :aria-busy="detailLoading">
                <p v-if="!detail && !detailLoading" class="tm-hotel-matching__placeholder">
                    <Icon name="bed" :size="24" />
                    {{ t('cms.hotels.matching.pick') }}
                </p>
                <EditorSkeleton v-else-if="!detail" variant="form" />

                <template v-else>
                    <div class="tm-hotel-matching__source">
                        <p class="tm-hotel-matching__eyebrow">
                            {{ t('cms.hotels.matching.fromOperator', { operator: detail.operator }) }}
                            <span class="tm-hotel-matching__code">#{{ detail.code }}</span>
                        </p>
                        <h2 class="tm-hotel-matching__name">{{ detail.name }}</h2>
                        <p class="tm-hotel-matching__meta">
                            <span v-if="detail.stars" class="tm-hotel-matching__stars">{{ '★'.repeat(detail.stars) }}</span>
                            {{ [detail.resort, detail.countryLabel].filter(Boolean).join(', ') }}
                            <a v-if="detail.lat !== null && detail.lng !== null" :href="mapLink(detail.lat, detail.lng)" target="_blank" rel="noopener" class="tm-hotel-matching__map">
                                <Icon name="map" :size="14" />{{ t('cms.hotels.matching.onMap') }}
                            </a>
                        </p>

                        <dl class="tm-hotel-matching__facts">
                            <div>
                                <dt>{{ t('cms.hotels.matching.searchesWeek') }}</dt>
                                <dd>{{ detail.demand }}</dd>
                            </div>
                            <div v-if="detail.price !== null">
                                <dt>{{ t('cms.hotels.matching.priceFrom') }}</dt>
                                <dd>{{ t('cms.hotels.matching.sums', { sum: sumsOf(detail.price) }) }}</dd>
                            </div>
                            <div>
                                <dt>{{ t('cms.hotels.matching.lastSeen') }}</dt>
                                <dd :class="{ 'is-note': detail.catalogOnly }">{{ detail.catalogOnly ? t('cms.hotels.matching.catalogOnly') : seenAt(detail.lastSeenAt) }}</dd>
                            </div>
                        </dl>

                        <div v-if="detail.rooms.length || detail.meals.length" class="tm-hotel-matching__sample">
                            <div v-if="detail.rooms.length">
                                <h3 class="tm-hotel-matching__label">{{ t('cms.hotels.matching.rooms') }}</h3>
                                <ul><li v-for="room in detail.rooms" :key="room">{{ room }}</li></ul>
                            </div>
                            <div v-if="detail.meals.length">
                                <h3 class="tm-hotel-matching__label">{{ t('cms.hotels.matching.meals') }}</h3>
                                <ul><li v-for="meal in detail.meals" :key="meal">{{ meal }}</li></ul>
                            </div>
                        </div>
                    </div>

                    <div v-if="detail.hotel" class="tm-hotel-matching__linked">
                        <h3 class="tm-hotel-matching__heading-3">
                            {{ detail.state === 'auto' ? t('cms.hotels.matching.autoLinked') : t('cms.hotels.matching.linkedTo') }}
                        </h3>
                        <div class="tm-hotel-matching__candidate is-linked">
                            <span class="tm-hotel-matching__thumb">
                                <img v-if="detail.hotel.cover" :src="detail.hotel.cover" alt="" loading="lazy">
                                <Icon v-else name="image" :size="16" />
                            </span>
                            <div class="tm-hotel-matching__candidate-body">
                                <NuxtLink :to="editorOf(detail.hotel.id)" class="tm-hotel-matching__candidate-name">{{ detail.hotel.name }}</NuxtLink>
                                <span class="tm-hotel-matching__row-meta">
                                    <span v-if="detail.hotel.stars" class="tm-hotel-matching__stars">{{ '★'.repeat(detail.hotel.stars) }}</span>
                                    {{ detail.hotel.resort }}
                                </span>
                                <ul v-if="detail.hotel.reasons.length" class="tm-hotel-matching__reasons">
                                    <li v-for="reason in detail.hotel.reasons" :key="reason.kind" :class="reason.ok ? 'is-ok' : 'is-off'">
                                        <Icon :name="reason.ok ? 'check' : 'close'" :size="12" />{{ reasonLabel(reason) }}
                                    </li>
                                </ul>
                            </div>
                        </div>
                        <div class="tm-hotel-matching__decide">
                            <template v-if="detail.state === 'auto'">
                                <Button icon="check" :loading="busy === 'confirm'" :disabled="Boolean(busy)" @click="confirm">{{ t('cms.hotels.matching.confirm') }}</Button>
                                <Button variant="secondary" icon="close" :loading="busy === 'reject'" :disabled="Boolean(busy)" @click="reject">{{ t('cms.hotels.matching.notThis') }}</Button>
                            </template>
                            <Button v-else variant="secondary" icon="unlink" :loading="busy === 'reject'" :disabled="Boolean(busy)" @click="unlinkConfirmed">{{ t('cms.hotels.matching.unlink') }}</Button>
                        </div>
                    </div>

                    <div v-else-if="detail.state === 'not_hotel'" class="tm-hotel-matching__linked">
                        <p class="tm-hotel-matching__note">{{ t('cms.hotels.matching.notHotelNote') }}</p>
                        <div class="tm-hotel-matching__decide">
                            <Button variant="secondary" icon="undo" :loading="busy === 'restoreRow'" :disabled="Boolean(busy)" @click="restoreRow">{{ t('cms.hotels.matching.restore') }}</Button>
                        </div>
                    </div>

                    <template v-else>
                        <div class="tm-hotel-matching__candidates">
                            <h3 class="tm-hotel-matching__heading-3">{{ t('cms.hotels.matching.candidates') }}</h3>
                            <p v-if="!detail.candidates.length" class="tm-hotel-matching__note">{{ t('cms.hotels.matching.noCandidates') }}</p>
                            <ul v-else>
                                <li v-for="candidate in detail.candidates" :key="candidate.id" class="tm-hotel-matching__candidate">
                                    <span class="tm-hotel-matching__thumb">
                                        <img v-if="candidate.cover" :src="candidate.cover" alt="" loading="lazy">
                                        <Icon v-else name="image" :size="16" />
                                    </span>
                                    <div class="tm-hotel-matching__candidate-body">
                                        <span class="tm-hotel-matching__candidate-head">
                                            <NuxtLink :to="editorOf(candidate.id)" class="tm-hotel-matching__candidate-name" target="_blank">{{ candidate.name }}</NuxtLink>
                                            <span class="tm-hotel-matching__score" :class="{ 'is-exact': candidate.exact }">{{ percentOf(candidate.score) }}%</span>
                                        </span>
                                        <span class="tm-hotel-matching__row-meta">
                                            <span v-if="candidate.stars" class="tm-hotel-matching__stars">{{ '★'.repeat(candidate.stars) }}</span>
                                            {{ candidate.resort }}
                                            <span v-if="candidate.status !== 'published'" class="tm-hotel-matching__draft">{{ t('cms.hotels.status.draft') }}</span>
                                        </span>
                                        <ul class="tm-hotel-matching__reasons">
                                            <li v-for="reason in candidate.reasons" :key="reason.kind" :class="reason.ok ? 'is-ok' : 'is-off'">
                                                <Icon :name="reason.ok ? 'check' : 'close'" :size="12" />{{ reasonLabel(reason) }}
                                            </li>
                                        </ul>
                                    </div>
                                    <Button size="sm" :loading="busy === 'link' && linking === candidate.id" :disabled="Boolean(busy)" @click="linkTo(candidate.id)">
                                        {{ t('cms.hotels.matching.thisOne') }}
                                    </Button>
                                </li>
                            </ul>
                        </div>

                        <div class="tm-hotel-matching__manual">
                            <SearchField
                                v-model="manualQuery"
                                :label="t('cms.hotels.matching.findCard')"
                                :placeholder="t('cms.hotels.matching.findCardPlaceholder', { country: detail.countryLabel })"
                                icon="search"
                                clearable
                                class="tm-hotel-matching__search"
                            />
                            <ul v-if="manualResults.length" class="tm-hotel-matching__found">
                                <li v-for="hotel in manualResults" :key="hotel.id">
                                    <span class="tm-hotel-matching__found-name">
                                        {{ hotel.name }}
                                        <span class="tm-hotel-matching__row-meta">
                                            <span v-if="hotel.stars" class="tm-hotel-matching__stars">{{ '★'.repeat(hotel.stars) }}</span>
                                            {{ hotel.resort }}
                                        </span>
                                    </span>
                                    <Button size="sm" variant="secondary" :loading="busy === 'link' && linking === hotel.id" :disabled="Boolean(busy)" @click="linkTo(hotel.id)">
                                        {{ t('cms.hotels.matching.linkHere') }}
                                    </Button>
                                </li>
                            </ul>
                            <p v-else-if="manualQuery.trim().length > 1 && !manualLoading" class="tm-hotel-matching__note">{{ t('cms.hotels.matching.nothingFound') }}</p>
                        </div>

                        <div class="tm-hotel-matching__decide is-split">
                            <Button icon="plus" :loading="busy === 'create'" :disabled="Boolean(busy)" @click="create">
                                {{ t('cms.hotels.matching.create', { name: detail.suggestedName || detail.name }) }}
                            </Button>
                            <span class="tm-hotel-matching__spacer" />
                            <Button variant="ghost" :loading="busy === 'skip'" :disabled="Boolean(busy)" @click="skip">{{ t('cms.hotels.matching.skip') }}</Button>
                            <Button variant="ghost" :loading="busy === 'notHotel'" :disabled="Boolean(busy)" @click="notHotel">{{ t('cms.hotels.matching.notHotel') }}</Button>
                        </div>
                    </template>

                    <div v-if="detail.siblings.length" class="tm-hotel-matching__siblings">
                        <h3 class="tm-hotel-matching__heading-3">{{ t('cms.hotels.matching.siblings') }}</h3>
                        <ul>
                            <li v-for="sibling in detail.siblings" :key="sibling.id">
                                <button type="button" class="tm-hotel-matching__sibling" @click="openSibling(sibling.id, sibling.state)">
                                    <span class="tm-hotel-matching__operator">{{ sibling.operator }}</span>
                                    <span class="tm-hotel-matching__sibling-name">{{ sibling.name }}</span>
                                    <span class="tm-hotel-matching__link-state" :class="`is-${sibling.state}`">{{ t(`cms.hotels.matching.states.${sibling.state}`) }}</span>
                                </button>
                            </li>
                        </ul>
                    </div>
                </template>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import Pagination from '~/shared/components/pagination/Pagination.vue'
import Tabs from '~/shared/components/tabs/Tabs.vue'
import type { IMatchReason, MatchState } from '~/modules/hotels/contracts/hotels'
import { formatDate } from '~/shared/helpers/format-date'
import { STATE_TABS, distanceOf, mapLink, percentOf, sumsOf } from './Matching.config'
import { useMatching } from './Matching.hooks'

const { t, locale } = useI18n()
const localePath = useLocalePath()

const {
    state, query, country, rows, total, pages, countries, status, lookupNote,
    page, perPage, setPage, setPerPage,
    selectedId, select, detail, detailLoading, busy,
    link, confirm, reject, notHotel, restoreRow, skip, unlinkConfirmed, create,
    manualQuery, manualResults, manualLoading, editorOf,
} = useMatching()

const linking = ref<string | null>(null)

async function linkTo(hotelId: string) {
    linking.value = hotelId

    try {
        await link(hotelId)
    }
    finally {
        linking.value = null
    }
}

function openSibling(id: string, siblingState: MatchState) {
    if (siblingState !== state.value) state.value = siblingState

    select(id)
}

const stateItems = computed(() => STATE_TABS.map(value => ({ value, label: t(`cms.hotels.matching.tabs.${value}`) })))

const countryOptions = computed(() => [
    { value: '', label: t('cms.hotels.allCountries') },
    ...countries.value.map(item => ({ value: item.slug, label: item.label })),
])

function reasonLabel(reason: IMatchReason): string {
    if (reason.kind === 'distance') {
        const distance = distanceOf(reason)

        return distance ? t(`cms.hotels.matching.reasons.${distance.key}`, { n: distance.n }) : t('cms.hotels.matching.reasons.distance')
    }

    return t(`cms.hotels.matching.reasons.${reason.kind}`)
}

const seenAt = (value: string) => formatDate(value, locale.value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

useSeoMeta({ title: () => t('cms.hotels.matching.title'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_matching.scss';
</style>
