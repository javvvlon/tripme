<template>
    <div class="tm-hotel-editor">
        <EditorSkeleton v-if="!ready && !loadError" variant="form" />
        <p v-else-if="loadError || !card" class="tm-hotel-editor__empty">{{ t('cms.hotels.editor.missing') }}</p>
        <template v-else>
            <header class="tm-hotel-editor__top">
                <div class="tm-hotel-editor__heading">
                    <NuxtLink :to="backTo" class="tm-hotel-editor__back" :aria-label="t('cms.hotels.editor.back')">
                        <Icon name="chevron-left" :size="18" />
                    </NuxtLink>
                    <div class="tm-hotel-editor__titles">
                        <h1 class="tm-hotel-editor__title">{{ draft.name || t('cms.hotels.editor.untitled') }}</h1>
                        <p class="tm-hotel-editor__subtitle">
                            <span v-if="draft.stars" class="tm-hotel-editor__stars">{{ '★'.repeat(draft.stars) }}</span>
                            {{ [draft.resort, card.countryLabel].filter(Boolean).join(', ') }}
                        </p>
                    </div>
                    <span class="tm-hotel-editor__state" :class="card.archivedAt ? 'is-archived' : `is-${card.status}`">
                        {{ card.archivedAt ? t('cms.hotels.status.archived') : t(`cms.hotels.status.${card.status}`) }}
                    </span>
                    <span class="tm-hotel-editor__save" :class="saveClass" role="status" aria-live="polite">{{ saveText }}</span>
                </div>

                <div class="tm-hotel-editor__actions">
                    <MoreMenu :label="t('cms.more')" :items="moreItems" @select="onMore" />
                    <Tooltip :text="t('cms.hotels.editor.saveHint')" align="end">
                        <Button
                            :variant="canPublish || conflict ? 'secondary' : 'primary'"
                            icon="check"
                            :disabled="!dirty || saveState === 'saving'"
                            :loading="saveState === 'saving'"
                            @click="save()"
                        >
                            {{ t('cms.hotels.editor.saveCta') }}
                        </Button>
                    </Tooltip>
                    <Tooltip :text="publishHint" :disabled="!publishHint" align="end">
                        <Button
                            v-if="canPublish"
                            icon="send"
                            :disabled="problems.length > 0 || Boolean(busy)"
                            :loading="busy === 'publish'"
                            @click="publish"
                        >
                            {{ t('cms.hotels.editor.publish') }}
                        </Button>
                    </Tooltip>
                </div>
            </header>

            <section v-if="conflict" class="tm-hotel-editor__conflict" role="alert">
                <Icon name="users" :size="18" class="tm-hotel-editor__conflict-icon" />
                <p class="tm-hotel-editor__conflict-text">
                    {{ t('cms.hotels.editor.conflict.text', { name: conflict.by?.name || t('cms.hotels.history.system'), time: conflictTime, fields: conflictFields }) }}
                </p>
                <div class="tm-hotel-editor__conflict-actions">
                    <Button type="button" size="sm" variant="secondary" :disabled="saveState === 'saving'" @click="takeTheirs">{{ t('cms.hotels.editor.conflict.takeTheirs') }}</Button>
                    <Button type="button" size="sm" :loading="saveState === 'saving'" @click="keepMine">{{ t('cms.hotels.editor.conflict.keepMine') }}</Button>
                </div>
            </section>

            <section v-if="card.archivedAt" class="tm-cms-archived tm-hotel-editor__archived" role="status">
                <Icon name="folder" :size="18" />
                <span>{{ t('cms.hotels.editor.archivedNote') }}</span>
                <Button type="button" size="sm" variant="secondary" icon="undo" :loading="busy === 'restore'" @click="restore">{{ t('cms.hotels.editor.restore') }}</Button>
            </section>

            <div class="tm-hotel-editor__body">
                <aside class="tm-hotel-editor__left">
                    <nav class="tm-hotel-editor__sections" :aria-label="t('cms.hotels.editor.sectionsLabel')">
                        <button
                            v-for="item in sectionItems" :key="item.value"
                            type="button"
                            class="tm-hotel-editor__section"
                            :class="{ 'is-on': section === item.value }"
                            :aria-current="section === item.value ? 'true' : undefined"
                            @click="section = item.value"
                        >
                            <Icon :name="SECTION_ICONS[item.value]" :size="16" />
                            <span class="tm-hotel-editor__section-label">{{ item.label }}</span>
                            <span v-if="item.note" class="tm-hotel-editor__section-note">{{ item.note }}</span>
                            <span v-else-if="item.done" class="tm-hotel-editor__section-done" :aria-label="t('cms.hotels.editor.sectionDone')"><Icon name="check" :size="14" /></span>
                        </button>
                    </nav>

                    <section class="tm-hotel-editor__checklist">
                        <h2 class="tm-hotel-editor__label">
                            {{ t('cms.hotels.editor.readiness') }}
                            <span class="tm-hotel-editor__score">{{ COMPLETENESS_CHECKS.length - missing.length }}/{{ COMPLETENESS_CHECKS.length }}</span>
                        </h2>
                        <ul>
                            <li v-for="check in COMPLETENESS_CHECKS" :key="check">
                                <button type="button" class="tm-hotel-editor__check" :class="{ 'is-done': checks?.[check] }" @click="goTo(check)">
                                    <span class="tm-hotel-editor__tick" aria-hidden="true"><Icon v-if="checks?.[check]" name="check" :size="12" /></span>
                                    <span>{{ t(`cms.hotels.checks.${check}`) }}</span>
                                    <span v-if="PUBLISH_CHECKS.includes(check) && !checks?.[check]" class="tm-hotel-editor__need">{{ t('cms.hotels.editor.needed') }}</span>
                                </button>
                            </li>
                        </ul>
                    </section>
                </aside>

                <section class="tm-hotel-editor__form" :aria-label="sectionItems.find(item => item.value === section)?.label">
                    <template v-if="section === 'main'">
                        <h2 class="tm-hotel-editor__heading-2">{{ t('cms.hotels.sections.main') }}</h2>
                        <div class="tm-hotel-editor__grid">
                            <Input v-model="draft.name" :label="t('cms.hotels.fields.name')" required class="is-wide" />

                            <div class="tm-hotel-editor__field is-wide">
                                <span class="tm-hotel-editor__field-label">{{ t('cms.hotels.fields.altNames') }}</span>
                                <div class="tm-hotel-editor__tags">
                                    <span v-for="name in draft.altNames" :key="name" class="tm-hotel-editor__tag">
                                        {{ name }}
                                        <button type="button" :aria-label="t('cms.hotels.editor.removeName', { name })" @click="removeAltName(name)"><Icon name="close" :size="12" /></button>
                                    </span>
                                    <input
                                        v-model="altName"
                                        class="tm-hotel-editor__tag-input"
                                        :placeholder="t('cms.hotels.fields.altNamesPlaceholder')"
                                        :aria-label="t('cms.hotels.fields.altNames')"
                                        @keydown.enter.prevent="addAltName"
                                        @blur="addAltName"
                                    >
                                </div>
                                <span class="tm-hotel-editor__hint">{{ t('cms.hotels.fields.altNamesHint') }}</span>
                            </div>

                            <div class="tm-hotel-editor__field">
                                <span class="tm-hotel-editor__field-label">{{ t('cms.hotels.fields.kind') }}</span>
                                <div class="tm-hotel-editor__choices" role="group">
                                    <button
                                        v-for="kind in HOTEL_KINDS" :key="kind" type="button"
                                        class="tm-hotel-editor__choice" :class="{ 'is-on': draft.kind === kind }" :aria-pressed="draft.kind === kind"
                                        @click="draft.kind = kind"
                                    >{{ t(`cms.hotels.kinds.${kind}`) }}</button>
                                </div>
                            </div>

                            <div class="tm-hotel-editor__field">
                                <span class="tm-hotel-editor__field-label">{{ t('cms.hotels.fields.stars') }}</span>
                                <div class="tm-hotel-editor__choices" role="group">
                                    <button
                                        v-for="value in [1, 2, 3, 4, 5]" :key="value" type="button"
                                        class="tm-hotel-editor__choice" :class="{ 'is-on': draft.stars === value }" :aria-pressed="draft.stars === value"
                                        @click="draft.stars = value"
                                    >{{ value }}★</button>
                                    <button type="button" class="tm-hotel-editor__choice" :class="{ 'is-on': draft.stars === null }" :aria-pressed="draft.stars === null" @click="draft.stars = null">
                                        {{ t('cms.hotels.fields.noStars') }}
                                    </button>
                                </div>
                            </div>

                            <SelectMenu v-model="draft.country" :options="countryOptions" :label="t('cms.hotels.fields.country')" />
                            <Input v-model="draft.resort" :label="t('cms.hotels.fields.resort')" />
                            <Input v-model="draft.address" :label="t('cms.hotels.fields.address')" class="is-wide" />

                            <div class="tm-hotel-editor__field is-wide">
                                <Input
                                    v-model="pointText"
                                    :label="t('cms.hotels.fields.point')"
                                    :hint="t('cms.hotels.fields.pointHint')"
                                    :error="pointError"
                                    placeholder="36.8569, 31.0566"
                                    @blur="applyPoint"
                                />
                                <a v-if="draft.lat !== null && draft.lng !== null" :href="mapLink(draft.lat, draft.lng)" target="_blank" rel="noopener" class="tm-hotel-editor__map">
                                    <Icon name="map" :size="14" />{{ t('cms.hotels.fields.openMap') }}
                                </a>
                            </div>

                            <Input v-model="draft.airport" :label="t('cms.hotels.fields.airport')" placeholder="AYT" />
                            <div class="tm-hotel-editor__pair">
                                <Input :model-value="draft.airportKm ?? ''" type="number" :label="t('cms.hotels.fields.airportKm')" @update:model-value="setNumber('airportKm', $event)" />
                                <Input :model-value="draft.transferMin ?? ''" type="number" :label="t('cms.hotels.fields.transferMin')" @update:model-value="setNumber('transferMin', $event)" />
                            </div>
                            <div class="tm-hotel-editor__pair">
                                <Input v-model="draft.checkIn" :label="t('cms.hotels.fields.checkIn')" placeholder="14:00" />
                                <Input v-model="draft.checkOut" :label="t('cms.hotels.fields.checkOut')" placeholder="12:00" />
                            </div>
                            <div class="tm-hotel-editor__pair">
                                <Input :model-value="draft.openedYear ?? ''" type="number" :label="t('cms.hotels.fields.openedYear')" @update:model-value="setNumber('openedYear', $event)" />
                                <Input :model-value="draft.renovatedYear ?? ''" type="number" :label="t('cms.hotels.fields.renovatedYear')" @update:model-value="setNumber('renovatedYear', $event)" />
                            </div>

                            <div class="tm-hotel-editor__field is-wide">
                                <span class="tm-hotel-editor__field-label">{{ t('cms.hotels.fields.suitsFor') }}</span>
                                <div class="tm-hotel-editor__choices is-wrap" role="group">
                                    <button
                                        v-for="value in SUITS_FOR" :key="value" type="button"
                                        class="tm-hotel-editor__choice" :class="{ 'is-on': draft.suitsFor.includes(value) }" :aria-pressed="draft.suitsFor.includes(value)"
                                        @click="toggleList('suitsFor', value)"
                                    >{{ t(`hotel.suits.${value}`) }}</button>
                                </div>
                            </div>
                        </div>
                    </template>

                    <template v-else-if="section === 'photos'">
                        <div class="tm-hotel-editor__photos-head">
                            <div>
                                <h2 class="tm-hotel-editor__heading-2">{{ t('cms.hotels.sections.photos') }}</h2>
                                <p class="tm-hotel-editor__hint">{{ t('cms.hotels.editor.photosHint', { n: draft.photos.length, min: MIN_PHOTOS, max: MAX_PHOTOS }) }}</p>
                            </div>
                            <div class="tm-hotel-editor__photos-actions">
                                <Button size="sm" variant="secondary" icon="image" :disabled="draft.photos.length >= MAX_PHOTOS" @click="pickFromLibrary">{{ t('cms.hotels.editor.fromLibrary') }}</Button>
                                <Button size="sm" icon="upload" :loading="busy === 'upload'" :disabled="draft.photos.length >= MAX_PHOTOS" @click="fileInput?.click()">{{ t('cms.hotels.editor.uploadPhotos') }}</Button>
                                <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden @change="onFiles">
                            </div>
                        </div>

                        <div
                            v-if="!draft.photos.length"
                            class="tm-hotel-editor__drop"
                            :class="{ 'is-over': dropOver }"
                            @dragover.prevent="dropOver = true"
                            @dragleave="dropOver = false"
                            @drop.prevent="onDrop"
                        >
                            <Icon name="image" :size="24" />
                            <p>{{ t('cms.hotels.editor.photosEmpty') }}</p>
                        </div>

                        <ol v-else class="tm-hotel-editor__photo-grid" @dragover.prevent @drop.prevent="onDrop">
                            <li
                                v-for="(photo, index) in draft.photos" :key="photo.url"
                                class="tm-hotel-editor__photo"
                                :class="{ 'is-cover': index === 0, 'is-dragging': dragFrom === index }"
                                draggable="true"
                                @dragstart="dragFrom = index"
                                @dragend="dragFrom = null"
                                @dragover.prevent
                                @drop.prevent.stop="dropOn(index)"
                            >
                                <div class="tm-hotel-editor__photo-image">
                                    <img :src="photo.url" alt="" loading="lazy">
                                    <span v-if="index === 0" class="tm-hotel-editor__cover">{{ t('cms.hotels.editor.cover') }}</span>
                                    <div class="tm-hotel-editor__photo-tools">
                                        <Tooltip v-if="index > 0" :text="t('cms.hotels.editor.makeCover')">
                                            <button type="button" :aria-label="t('cms.hotels.editor.makeCover')" @click="movePhoto(index, 0)"><Icon name="star" :size="14" /></button>
                                        </Tooltip>
                                        <Tooltip :text="t('cms.hotels.editor.removePhoto')" align="end">
                                            <button type="button" :aria-label="t('cms.hotels.editor.removePhoto')" @click="removePhoto(index)"><Icon name="trash" :size="14" /></button>
                                        </Tooltip>
                                    </div>
                                </div>
                                <SelectMenu :model-value="photo.category" :options="categoryOptions" size="sm" @update:model-value="setCategory(index, $event)" />
                                <input
                                    class="tm-hotel-editor__caption"
                                    :value="photo.caption.ru ?? ''"
                                    :placeholder="t('cms.hotels.editor.caption')"
                                    :aria-label="t('cms.hotels.editor.caption')"
                                    maxlength="140"
                                    @input="setCaption(index, ($event.target as HTMLInputElement).value)"
                                >
                            </li>
                        </ol>
                    </template>

                    <template v-else-if="section === 'amenities'">
                        <h2 class="tm-hotel-editor__heading-2">{{ t('cms.hotels.sections.amenities') }}</h2>
                        <p class="tm-hotel-editor__hint">{{ t('cms.hotels.editor.amenitiesHint', { n: MAX_TOP_AMENITIES }) }}</p>

                        <div class="tm-hotel-editor__amenities">
                            <section v-for="group in amenityGroups" :key="group.key" class="tm-hotel-editor__amenity-group">
                                <h3 class="tm-hotel-editor__label">{{ t(`hotel.groups.${group.key}`) }}</h3>
                                <ul>
                                    <li v-for="def in group.items" :key="def.key" class="tm-hotel-editor__amenity" :class="{ 'is-on': def.key in draft.amenities }">
                                        <label class="tm-hotel-editor__amenity-toggle">
                                            <input type="checkbox" :checked="def.key in draft.amenities" @change="toggleAmenity(def)">
                                            <span>{{ t(`hotel.amenity.${def.key}`) }}</span>
                                        </label>
                                        <input
                                            v-if="def.key in draft.amenities && def.value !== 'flag'"
                                            class="tm-hotel-editor__amenity-value"
                                            :type="def.value === 'count' ? 'number' : 'text'"
                                            :value="draft.amenities[def.key] === true ? '' : draft.amenities[def.key]"
                                            :placeholder="def.value === 'count' ? t('cms.hotels.editor.count') : t('cms.hotels.editor.ages')"
                                            :aria-label="t(`hotel.amenity.${def.key}`)"
                                            min="1"
                                            @input="setAmenityValue(def, ($event.target as HTMLInputElement).value)"
                                        >
                                        <Tooltip v-if="def.key in draft.amenities" :text="draft.topAmenities.includes(def.key) ? t('cms.hotels.editor.untop') : t('cms.hotels.editor.top')" align="end">
                                            <button
                                                type="button"
                                                class="tm-hotel-editor__top-toggle"
                                                :class="{ 'is-on': draft.topAmenities.includes(def.key) }"
                                                :aria-pressed="draft.topAmenities.includes(def.key)"
                                                :aria-label="t('cms.hotels.editor.top')"
                                                :disabled="!draft.topAmenities.includes(def.key) && draft.topAmenities.length >= MAX_TOP_AMENITIES"
                                                @click="toggleTop(def.key)"
                                            >
                                                <Icon name="star" :size="14" />
                                            </button>
                                        </Tooltip>
                                    </li>
                                </ul>
                            </section>
                        </div>

                        <h3 class="tm-hotel-editor__heading-3">{{ t('cms.hotels.editor.beach') }}</h3>
                        <div class="tm-hotel-editor__grid">
                            <div class="tm-hotel-editor__field">
                                <span class="tm-hotel-editor__field-label">{{ t('cms.hotels.fields.beachLine') }}</span>
                                <div class="tm-hotel-editor__choices" role="group">
                                    <button
                                        v-for="line in BEACH_LINES" :key="line" type="button"
                                        class="tm-hotel-editor__choice" :class="{ 'is-on': draft.beachLine === line }" :aria-pressed="draft.beachLine === line"
                                        @click="draft.beachLine = draft.beachLine === line ? '' : line"
                                    >{{ line === 'none' ? t('hotel.beach.none') : t('hotel.beach.line', { n: line }) }}</button>
                                </div>
                            </div>
                            <SelectMenu v-model="draft.beachType" :options="beachTypeOptions" :label="t('cms.hotels.fields.beachType')" />
                            <Input :model-value="draft.beachM ?? ''" type="number" :label="t('cms.hotels.fields.beachM')" @update:model-value="setNumber('beachM', $event)" />
                            <Input :model-value="draft.territoryHa ?? ''" type="number" :label="t('cms.hotels.fields.territoryHa')" @update:model-value="setNumber('territoryHa', $event)" />
                        </div>
                    </template>

                    <template v-else-if="section === 'texts'">
                        <div class="tm-hotel-editor__texts-head">
                            <h2 class="tm-hotel-editor__heading-2">{{ t('cms.hotels.sections.texts') }}</h2>
                            <Tabs v-model="locale" :items="localeItems" variant="segment" :aria-label="t('cms.hotels.editor.language')" />
                        </div>
                        <Input
                            v-model="draft.texts[locale].short"
                            :label="t('cms.hotels.fields.short')"
                            :hint="t('cms.hotels.fields.shortHint', { n: draft.texts[locale].short.length, max: SHORT_MAX })"
                            :rows="2"
                            :error="draft.texts[locale].short.length > SHORT_MAX ? t('cms.hotels.fields.tooLong') : ''"
                        />
                        <Input
                            v-model="draft.texts[locale].about"
                            :label="t('cms.hotels.fields.about')"
                            :hint="t('cms.hotels.fields.aboutHint', { n: draft.texts[locale].about.length, max: ABOUT_MAX })"
                            :rows="12"
                            :error="draft.texts[locale].about.length > ABOUT_MAX ? t('cms.hotels.fields.tooLong') : ''"
                        />
                        <p class="tm-hotel-editor__hint">{{ t('cms.hotels.editor.voiceHint') }}</p>
                    </template>

                    <template v-else-if="section === 'operators'">
                        <h2 class="tm-hotel-editor__heading-2">{{ t('cms.hotels.sections.operators') }}</h2>
                        <p class="tm-hotel-editor__hint">{{ t('cms.hotels.editor.operatorsHint') }}</p>
                        <p v-if="!card.suppliers.length" class="tm-hotel-editor__empty-note">{{ t('cms.hotels.editor.noOperators') }}</p>
                        <table v-else class="tm-hotel-editor__operators">
                            <thead>
                                <tr>
                                    <th scope="col">{{ t('cms.hotels.editor.operator') }}</th>
                                    <th scope="col">{{ t('cms.hotels.editor.operatorName') }}</th>
                                    <th scope="col">{{ t('cms.hotels.editor.link') }}</th>
                                    <th scope="col" class="is-num">{{ t('cms.hotels.columns.demand') }}</th>
                                    <th scope="col" class="is-actions"><span class="sr-only">{{ t('cms.hotels.editor.unlink') }}</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="row in card.suppliers" :key="row.id">
                                    <td>{{ row.operator }}<span class="tm-hotel-editor__code">#{{ row.code }}</span></td>
                                    <td>{{ row.name }}<span v-if="row.resort" class="tm-hotel-editor__code">{{ row.resort }}</span></td>
                                    <td><span class="tm-hotel-editor__link-state" :class="`is-${row.state}`">{{ t(`cms.hotels.matching.states.${row.state}`) }}</span></td>
                                    <td class="is-num">{{ row.demand || '—' }}</td>
                                    <td class="is-actions">
                                        <Tooltip :text="t('cms.hotels.editor.unlink')" align="end">
                                            <button type="button" class="tm-hotel-editor__unlink" :aria-label="t('cms.hotels.editor.unlink')" @click="unlink(row.id, row.name)">
                                                <Icon name="unlink" :size="15" />
                                            </button>
                                        </Tooltip>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        <NuxtLink :to="localePath('/app/hotels/matching')" class="tm-hotel-editor__matching-link">
                            {{ t('cms.hotels.editor.toMatching') }}<Icon name="arrow-right" :size="14" />
                        </NuxtLink>
                    </template>

                    <template v-else-if="section === 'history'">
                        <h2 class="tm-hotel-editor__heading-2">{{ t('cms.hotels.sections.history') }}</h2>
                        <p class="tm-hotel-editor__hint">{{ t('cms.hotels.history.hint') }}</p>
                        <HotelHistory :hotel-id="card.id" :version="historyVersion" :countries="countries" />
                    </template>
                </section>

                <aside class="tm-hotel-editor__preview" :aria-label="t('cms.hotels.editor.preview')">
                    <h2 class="tm-hotel-editor__label">{{ t('cms.hotels.editor.preview') }}</h2>
                    <div class="tm-hotel-editor__preview-card">
                        <HotelGallery v-if="draft.photos.length" :photos="galleryPhotos" :name="draft.name" compact />
                        <div v-else class="tm-hotel-editor__preview-empty"><Icon name="image" :size="20" /></div>
                        <div class="tm-hotel-editor__preview-body">
                            <p class="tm-hotel-editor__preview-meta">
                                <span v-if="draft.stars">{{ '★'.repeat(draft.stars) }}</span>
                                {{ [draft.resort, card.countryLabel].filter(Boolean).join(', ') }}
                            </p>
                            <h3 class="tm-hotel-editor__preview-name">{{ draft.name }}</h3>
                            <HotelAbout :hotel="aboutView" compact />
                        </div>
                    </div>
                    <p class="tm-hotel-editor__hint">{{ t('cms.hotels.editor.previewHint') }}</p>
                </aside>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import Tooltip from '~/shared/components/tooltip/Tooltip.vue'
import MoreMenu from '~/shared/components/moreMenu/MoreMenu.vue'
import Tabs from '~/shared/components/tabs/Tabs.vue'
import HotelAbout from '~/shared/components/hotelAbout/HotelAbout.vue'
import HotelGallery from '~/shared/components/hotelGallery/HotelGallery.vue'
import HotelHistory from '~/modules/hotels/components/hotelHistory/HotelHistory.vue'
import { fieldLabelKey } from '~/modules/hotels/components/hotelHistory/HotelHistory.config'
import { formatDate } from '~/shared/helpers/format-date'
import type { IHotelAboutView } from '~/shared/components/hotelAbout/HotelAbout.d'
import {
    ABOUT_MAX, AMENITY_GROUPS, BEACH_LINES, BEACH_TYPES, COMPLETENESS_CHECKS, HOTEL_KINDS, HOTEL_SECTIONS, MAX_PHOTOS, MAX_TOP_AMENITIES,
    MIN_PHOTOS, PHOTO_CATEGORIES, PUBLISH_CHECKS, SHORT_MAX, SUITS_FOR,
} from '~/modules/hotels/contracts/hotels'
import type { HotelSection } from '~/modules/hotels/contracts/hotels'
import { SECTION_ICONS, mapLink } from './Hotel.config'
import { useHotelEditor } from './Hotel.hooks'

const { t, locale: uiLocale } = useI18n()
const localePath = useLocalePath()

const {
    card, draft, ready, loadError, section, locale, saveState, savedAt, dirty, save, conflict, takeTheirs, keepMine, historyVersion, busy, amenities, countries,
    checks, missing, problems, goTo, setNumber, pointText, pointError, applyPoint,
    altName, addAltName, removeAltName, toggleList, toggleAmenity, setAmenityValue, toggleTop,
    upload, pickFromLibrary, removePhoto, movePhoto, setCategory, setCaption, unlink,
    publish, unpublish, archive, restore, localeFilled, backTo, locales,
} = useHotelEditor()

const canPublish = computed(() => Boolean(card.value && card.value.status !== 'published' && !card.value.archivedAt))

const conflictTime = computed(() => (conflict.value ? formatDate(conflict.value.at, uiLocale.value, { hour: '2-digit', minute: '2-digit' }) : ''))

const conflictFields = computed(() => [...new Set((conflict.value?.fields ?? []).map(field => t(fieldLabelKey(field))))].join(', '))

const saveText = computed(() => {
    if (saveState.value === 'saving') return t('cms.hotels.editor.save.saving')
    if (saveState.value === 'conflict') return t('cms.hotels.editor.save.conflict')
    if (saveState.value === 'error' && dirty.value) return t('cms.hotels.editor.save.error')
    if (dirty.value) return t('cms.hotels.editor.save.dirty')
    if (savedAt.value) return t('cms.hotels.editor.save.savedAt', { time: formatDate(savedAt.value.toISOString(), uiLocale.value, { hour: '2-digit', minute: '2-digit' }) })

    return ''
})

const saveClass = computed(() => {
    if (saveState.value === 'saving') return 'is-saving'
    if ((saveState.value === 'error' || saveState.value === 'conflict') && dirty.value) return 'is-error'

    return dirty.value ? 'is-dirty' : 'is-saved'
})

const fileInput = ref<HTMLInputElement | null>(null)
const dragFrom = ref<number | null>(null)
const dropOver = ref(false)

function onFiles(event: Event) {
    const input = event.target as HTMLInputElement

    void upload(input.files).finally(() => { input.value = '' })
}

function onDrop(event: DragEvent) {
    dropOver.value = false

    if (event.dataTransfer?.files.length) void upload(event.dataTransfer.files)
}

function dropOn(index: number) {
    if (dragFrom.value !== null) movePhoto(dragFrom.value, index)

    dragFrom.value = null
}

const sectionItems = computed(() => HOTEL_SECTIONS.map((value: HotelSection) => {
    const done = {
        main: Boolean(checks.value?.basics && checks.value.place && checks.value.pin),
        photos: Boolean(checks.value?.photos),
        amenities: Boolean(checks.value?.amenities && checks.value.beach),
        texts: Boolean(checks.value?.short && checks.value.about && checks.value.translations),
        operators: Boolean(card.value?.suppliers.length),
        history: false,
    }[value]

    const note = value === 'photos' ? String(draft.photos?.length ?? 0) : value === 'operators' ? String(card.value?.suppliers.length ?? 0) : ''

    return { value, label: t(`cms.hotels.sections.${value}`), done, note }
}))

const publishHint = computed(() => (problems.value.length
    ? t('cms.hotels.editor.publishMissing', { list: problems.value.map(check => t(`cms.hotels.checks.${check}`).toLowerCase()).join(', ') })
    : ''))

const moreItems = computed(() => {
    if (!card.value) return []

    const items = []

    if (card.value.status === 'published' && !card.value.archivedAt) items.push({ key: 'unpublish', label: t('cms.hotels.editor.unpublish'), icon: 'eye-off' })
    if (!card.value.archivedAt) items.push({ key: 'archive', label: t('cms.hotels.editor.archive'), icon: 'folder' })

    return items
})

function onMore(key: string) {
    if (key === 'unpublish') void unpublish()
    if (key === 'archive') void archive()
}

const countryOptions = computed(() => countries.value.map(item => ({ value: item.slug, label: item.label })))

const categoryOptions = computed(() => PHOTO_CATEGORIES.map(value => ({ value, label: t(`cms.hotels.categories.${value}`) })))

const beachTypeOptions = computed(() => [{ value: '', label: '—' }, ...BEACH_TYPES.map(value => ({ value, label: t(`hotel.beach.types.${value}`) }))])

const localeItems = computed(() => locales.map(value => ({ value, label: value.toUpperCase(), attention: !localeFilled(value) })))

const amenityGroups = computed(() => AMENITY_GROUPS.map(key => ({ key, items: amenities.value.filter(def => def.group === key) })).filter(group => group.items.length))

const galleryPhotos = computed(() => draft.photos.map(photo => ({ url: photo.url, caption: photo.caption.ru ?? '' })))

const aboutView = computed<IHotelAboutView>(() => ({
    short: draft.texts.ru.short,
    about: draft.texts.ru.about,
    amenities: draft.amenities,
    topAmenities: draft.topAmenities,
    suitsFor: draft.suitsFor,
    beachLine: draft.beachLine,
    beachType: draft.beachType,
    beachM: draft.beachM,
    airport: draft.airport,
    airportKm: draft.airportKm,
    transferMin: draft.transferMin,
    checkIn: draft.checkIn,
    checkOut: draft.checkOut,
    openedYear: draft.openedYear,
    renovatedYear: draft.renovatedYear,
}))

useSeoMeta({ title: () => draft.name || t('cms.hotels.title'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_hotel.scss';
</style>
