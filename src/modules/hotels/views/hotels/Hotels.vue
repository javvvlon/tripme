<template>
    <div class="tm-cms-hotels">
        <div class="tm-cms-hotels__head">
            <SectionHead :level="1" :title="t('cms.hotels.title')" :sub="t('cms.hotels.lead')" />
            <div class="tm-cms-hotels__head-actions">
                <Button size="md" variant="secondary" icon="upload" @click="importing = true">{{ t('cms.hotels.import.open') }}</Button>
                <Button size="md" icon="plus" @click="open">{{ t('cms.hotels.create') }}</Button>
            </div>
        </div>

        <section v-if="stats" class="tm-cms-hotels__facts" :aria-label="t('cms.hotels.facts')">
            <div class="tm-cms-hotels__fact is-wide">
                <span class="tm-cms-hotels__fact-label">{{ t('cms.hotels.coverage') }}</span>
                <span class="tm-cms-hotels__fact-value">{{ stats.coverage.percent }}%</span>
                <span class="tm-cms-hotels__bar" aria-hidden="true"><span :style="{ width: `${stats.coverage.percent}%` }" /></span>
                <span class="tm-cms-hotels__fact-note">{{ t('cms.hotels.coverageNote') }}</span>
            </div>
            <div class="tm-cms-hotels__fact">
                <span class="tm-cms-hotels__fact-label">{{ t('cms.hotels.publishedLabel') }}</span>
                <span class="tm-cms-hotels__fact-value">{{ stats.published }} <small>/ {{ stats.total }}</small></span>
                <span class="tm-cms-hotels__fact-note">{{ t('cms.hotels.noPhotos', { n: stats.noPhotos }) }}</span>
            </div>
            <NuxtLink :to="localePath('/app/hotels/matching')" class="tm-cms-hotels__fact is-link">
                <span class="tm-cms-hotels__fact-label">{{ t('cms.hotels.queueLabel') }}</span>
                <span class="tm-cms-hotels__fact-value">{{ stats.pending }}</span>
                <span class="tm-cms-hotels__fact-note">
                    {{ t('cms.hotels.autoToCheck', { n: stats.auto }) }}
                    <Icon name="arrow-right" :size="14" />
                </span>
            </NuxtLink>
        </section>

        <div class="tm-cms-hotels__actions">
            <SearchField
                v-model="query"
                :label="t('cms.hotels.search')"
                :placeholder="t('cms.hotels.searchPlaceholder')"
                icon="search"
                clearable
                class="tm-cms-hotels__search"
            />
            <SelectMenu v-model="country" :options="countryOptions" class="tm-cms-hotels__country" />
        </div>

        <EditorSkeleton v-if="status === 'pending' && !rows.length" variant="rows" />

        <p v-else-if="!rows.length" class="tm-cms-hotels__empty">
            {{ query || country ? t('cms.hotels.noMatches') : t('cms.hotels.empty') }}
        </p>

        <table v-else class="tm-cms-hotels__table">
            <thead>
                <tr>
                    <th scope="col" class="is-cover"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.photo') }}</span></th>
                    <th scope="col" class="is-name"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.hotel') }}</span></th>
                    <th scope="col" class="is-fill"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.filled') }}</span></th>
                    <th scope="col" class="is-num"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.demand') }}</span></th>
                    <th scope="col" class="is-num"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.operators') }}</span></th>
                    <th scope="col" class="is-status"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.status') }}</span></th>
                    <th scope="col" class="is-owner"><span class="tm-cms-hotels__th">{{ t('cms.hotels.columns.updated') }}</span></th>
                    <th v-if="hasArchived" scope="col" class="is-remove"><span class="sr-only">{{ t('cms.archive.delete.action') }}</span></th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="row in rows" :key="row.id"
                    class="tm-cms-hotels__row"
                    tabindex="0"
                    @click="go(row.id)"
                    @keydown.enter="go(row.id)"
                >
                    <td class="is-cover">
                        <span class="tm-cms-hotels__thumb">
                            <img v-if="row.cover" :src="row.cover" alt="" loading="lazy">
                            <Icon v-else name="image" :size="16" />
                        </span>
                    </td>
                    <td class="is-name">
                        <span class="tm-cms-hotels__name">{{ row.name }}</span>
                        <span class="tm-cms-hotels__meta">
                            <span v-if="row.stars" class="tm-cms-hotels__stars">{{ '★'.repeat(row.stars) }}</span>
                            {{ [row.resort, row.countryLabel].filter(Boolean).join(', ') }}
                        </span>
                    </td>
                    <td class="is-fill">
                        <span class="tm-cms-hotels__fill">
                            <span class="tm-cms-hotels__fill-bar" aria-hidden="true">
                                <span :style="{ width: `${row.completeness.score / row.completeness.total * 100}%` }" :class="{ 'is-done': row.completeness.score === row.completeness.total }" />
                            </span>
                            <span class="tm-cms-hotels__muted">{{ row.completeness.score }}/{{ row.completeness.total }}</span>
                        </span>
                    </td>
                    <td class="is-num">{{ row.demand || '—' }}</td>
                    <td class="is-num">{{ row.operators || '—' }}</td>
                    <td class="is-status">
                        <span class="tm-cms-hotels__state" :class="row.archivedAt ? 'is-archived' : `is-${row.status}`">
                            {{ row.archivedAt ? t('cms.hotels.status.archived') : t(`cms.hotels.status.${row.status}`) }}
                        </span>
                    </td>
                    <td class="is-owner">
                        <span class="tm-cms-hotels__updated">
                            <span>{{ row.updatedBy?.name || '—' }}</span>
                            <span class="tm-cms-hotels__muted">{{ changedAt(row.updatedAt) }}</span>
                        </span>
                    </td>
                    <td v-if="hasArchived" class="is-remove" @click.stop @keydown.enter.stop>
                        <DeleteButton v-if="row.archivedAt" :label="t('cms.archive.delete.action')" :busy="removing === row.id" @click="removeHotel(row)" />
                    </td>
                </tr>
            </tbody>
        </table>

        <Pagination
            :page="page" :pages="pages" :total="total" :per-page="perPage"
            @update:page="setPage" @update:per-page="setPerPage"
        />

        <Modal
            v-model="creating"
            :title="t('cms.hotels.newTitle')"
            :description="t('cms.hotels.newLead')"
            :confirm-label="t('cms.hotels.createConfirm')"
            :busy="busy"
            :disabled="!canCreate"
            :error="error"
            @confirm="submit"
        >
            <Input v-model="draft.name" :label="t('cms.hotels.fields.name')" required />
            <SelectMenu v-model="draft.country" :options="newCountryOptions" :label="t('cms.hotels.fields.country')" :placeholder="t('cms.hotels.fields.countryPick')" />
            <SelectMenu v-model="draft.stars" :options="starOptions" :label="t('cms.hotels.fields.stars')" />
            <Input v-model="draft.resort" :label="t('cms.hotels.fields.resort')" />
        </Modal>

        <HotelImport v-model="importing" :options="importOptions" @done="imported" />
    </div>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import Modal from '~/shared/components/modal/Modal.vue'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import Pagination from '~/shared/components/pagination/Pagination.vue'
import DeleteButton from '~/shared/components/deleteButton/DeleteButton.vue'
import HotelImport from '~/modules/hotels/components/hotelImport/HotelImport.vue'
import { formatDate } from '~/shared/helpers/format-date'
import { useHotels } from './Hotels.hooks'
import { STAR_OPTIONS } from './Hotels.config'

const { t, locale } = useI18n()
const localePath = useLocalePath()

const {
    query, country, rows, total, pages, countries, status, stats, options,
    page, perPage, setPage, setPerPage,
    creating, busy, error, draft, canCreate, open, submit, go,
    importing, importOptions, imported,
    removing, hasArchived, removeHotel,
} = useHotels()

const changedAt = (value: string) => formatDate(value, locale.value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const countryOptions = computed(() => [
    { value: '', label: t('cms.hotels.allCountries') },
    ...countries.value.map(item => ({ value: item.slug, label: item.label })),
])

const newCountryOptions = computed(() => options.value.countries.map(item => ({ value: item.slug, label: item.label })))

const starOptions = computed(() => STAR_OPTIONS.map(value => ({ value, label: value ? '★'.repeat(Number(value)) : t('cms.hotels.fields.noStars') })))

useSeoMeta({ title: () => t('cms.hotels.title'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_hotels.scss';
</style>
