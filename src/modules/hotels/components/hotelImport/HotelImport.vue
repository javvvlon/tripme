<template>
    <Modal
        v-model="open"
        :title="t('cms.hotels.import.title')"
        :description="t(`cms.hotels.import.leads.${step}`)"
        :size="step === 'pick' ? 'md' : 'xl'"
        :confirm-label="confirmLabel"
        :cancel-label="cancelLabel"
        :busy-label="busyLabel"
        :busy="busy"
        :disabled="disabled"
        :error="error"
        @confirm="confirm"
    >
        <div v-if="step === 'pick'" class="tm-hotel-import">
            <section class="tm-hotel-import__template">
                <div class="tm-hotel-import__template-copy">
                    <p class="tm-hotel-import__template-title">{{ t('cms.hotels.import.templateTitle') }}</p>
                    <p class="tm-hotel-import__template-text">{{ t('cms.hotels.import.templateText') }}</p>
                </div>
                <Button variant="secondary" size="sm" icon="copy" @click="copyTemplate">{{ t('cms.hotels.import.copyTemplate') }}</Button>
            </section>

            <label
                class="tm-hotel-import__drop"
                :class="{ 'is-over': dragging }"
                @dragenter.prevent="dragging = true"
                @dragover.prevent="dragging = true"
                @dragleave.prevent="dragging = false"
                @drop.prevent="drop"
            >
                <input type="file" class="sr-only" multiple :accept="ACCEPT" @change="pickFiles">
                <Icon name="upload" :size="20" />
                <span class="tm-hotel-import__drop-title">{{ t('cms.hotels.import.dropTitle') }}</span>
                <span class="tm-hotel-import__drop-note">{{ t('cms.hotels.import.dropNote', { max: IMPORT_MAX_ROWS }) }}</span>
            </label>

            <ul v-if="files.length" class="tm-hotel-import__files">
                <li v-for="file in files" :key="file.id" class="tm-hotel-import__file" :class="{ 'is-failed': file.failed }">
                    <Icon name="doc" :size="16" />
                    <span class="tm-hotel-import__file-name">{{ file.name }}</span>
                    <span class="tm-hotel-import__file-note">{{ file.failed ? t('cms.hotels.import.fileInvalid') : t('cms.hotels.import.hotels', { n: file.count }) }}</span>
                    <button type="button" class="tm-hotel-import__file-remove" :aria-label="t('cms.hotels.import.removeFile')" @click.prevent="removeFile(file.id)">
                        <Icon name="close" :size="14" />
                    </button>
                </li>
            </ul>

            <Input
                v-model="pasted"
                class="tm-hotel-import__paste"
                :rows="6"
                :label="t('cms.hotels.import.pasteLabel')"
                :placeholder="PASTE_PLACEHOLDER"
                :error="pasteError"
            />

            <p v-if="items.length" class="tm-hotel-import__total" :class="{ 'is-error': tooMany }">
                {{ tooMany ? t('cms.hotels.import.errors.too_many', { max: IMPORT_MAX_ROWS }) : t('cms.hotels.import.found', { n: items.length }) }}
            </p>
        </div>

        <div v-else-if="step === 'review'" class="tm-hotel-import">
            <div class="tm-hotel-import__bar">
                <ul class="tm-hotel-import__counts">
                    <li><span>{{ t('cms.hotels.import.counts.create') }}</span> <b>{{ counts.create }}</b></li>
                    <li><span>{{ t('cms.hotels.import.counts.update') }}</span> <b>{{ counts.update }}</b></li>
                    <li v-if="counts.invalid" class="is-invalid"><span>{{ t('cms.hotels.import.counts.invalid') }}</span> <b>{{ counts.invalid }}</b></li>
                </ul>
                <Button variant="ghost" size="sm" icon="upload" @click="back">{{ t('cms.hotels.import.back') }}</Button>
            </div>

            <div v-if="counts.overwrites" class="tm-hotel-import__overwrite">
                <Checkbox v-model="overwrite" :label="t('cms.hotels.import.overwrite')" />
                <span class="tm-hotel-import__overwrite-note">{{ t('cms.hotels.import.overwriteNote', { n: counts.overwrites }) }}</span>
            </div>

            <div class="tm-hotel-import__scroll">
                <table class="tm-hotel-import__table">
                    <thead>
                        <tr>
                            <th scope="col" class="is-pick">
                                <Checkbox
                                    :model-value="allPicked"
                                    :indeterminate="somePicked"
                                    :disabled="!selectable.length"
                                    :label="t('cms.hotels.import.pickAll')"
                                    hide-label
                                    @update:model-value="toggleAll"
                                />
                            </th>
                            <th scope="col" class="is-index">№</th>
                            <th scope="col" class="is-hotel">{{ t('cms.hotels.import.columns.hotel') }}</th>
                            <th scope="col" class="is-action">{{ t('cms.hotels.import.columns.action') }}</th>
                            <th scope="col" class="is-data">{{ t('cms.hotels.import.columns.data') }}</th>
                            <th scope="col" class="is-notes">{{ t('cms.hotels.import.columns.notes') }}</th>
                            <th scope="col" class="is-more"><span class="sr-only">{{ t('cms.hotels.import.columns.more') }}</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <template v-for="view in views" :key="view.row.index">
                            <tr
                                class="tm-hotel-import__row"
                                :class="{
                                    'is-off': !picked.includes(view.row.index),
                                    'is-invalid': view.row.action === 'invalid',
                                    'is-open': expanded.includes(view.row.index),
                                }"
                                @click="toggleExpand(view.row.index)"
                            >
                                <td class="is-pick" @click.stop>
                                    <Checkbox
                                        :model-value="picked.includes(view.row.index)"
                                        :disabled="view.row.action === 'invalid'"
                                        :label="t('cms.hotels.import.pickRow', { name: view.row.name || view.row.index + 1 })"
                                        hide-label
                                        @update:model-value="toggle(view.row.index, $event)"
                                    />
                                </td>
                                <td class="is-index">{{ view.row.index + 1 }}</td>
                                <td class="is-hotel">
                                    <span class="tm-hotel-import__name">{{ view.row.name || t('cms.hotels.import.noName') }}</span>
                                    <span class="tm-hotel-import__meta">
                                        <span v-if="view.row.stars" class="tm-hotel-import__stars">{{ '★'.repeat(view.row.stars) }}</span>
                                        {{ [view.row.resort, view.row.countryLabel].filter(Boolean).join(', ') }}
                                    </span>
                                </td>
                                <td class="is-action">
                                    <span v-if="view.row.action === 'invalid'" class="tm-hotel-import__tag is-invalid">{{ t('cms.hotels.import.actions.invalid') }}</span>
                                    <template v-else-if="view.target">
                                        <span class="tm-hotel-import__tag is-update">{{ t('cms.hotels.import.actions.update') }}</span>
                                        <NuxtLink :to="hotelLink(view.target.id)" target="_blank" class="tm-hotel-import__target" @click.stop>
                                            {{ view.target.name }}
                                            <Icon name="arrow-up-right" :size="12" />
                                        </NuxtLink>
                                    </template>
                                    <template v-else>
                                        <span class="tm-hotel-import__tag is-create">{{ t('cms.hotels.import.actions.create') }}</span>
                                        <span v-if="view.row.similar" class="tm-hotel-import__hint">{{ t('cms.hotels.import.similarHint') }}</span>
                                    </template>
                                </td>
                                <td class="is-data">
                                    <template v-if="view.row.action !== 'invalid'">
                                        <span class="tm-hotel-import__fields">
                                            {{ applied(view) ? t('cms.hotels.import.fields', { n: applied(view) }) : t('cms.hotels.import.nothingNew') }}
                                            <span v-for="locale in view.row.locales" :key="locale" class="tm-hotel-import__locale">{{ locale.toUpperCase() }}</span>
                                        </span>
                                        <span v-if="view.overwrites" class="tm-hotel-import__sub" :class="{ 'is-warn': overwrite }">
                                            {{ overwrite ? t('cms.hotels.import.willOverwrite', { n: view.overwrites }) : t('cms.hotels.import.willKeep', { n: view.overwrites }) }}
                                        </span>
                                    </template>
                                    <span v-else class="tm-hotel-import__sub">—</span>
                                </td>
                                <td class="is-notes">
                                    <span v-if="view.row.errors.length" class="tm-hotel-import__note is-error">{{ noteText(view.row.errors[0]!) }}</span>
                                    <span v-else-if="view.row.warnings.length" class="tm-hotel-import__note is-warn">
                                        {{ noteText(view.row.warnings[0]!) }}
                                        <b v-if="view.row.warnings.length > 1">+{{ view.row.warnings.length - 1 }}</b>
                                    </span>
                                    <span v-else class="tm-hotel-import__sub">—</span>
                                </td>
                                <td class="is-more">
                                    <button
                                        type="button"
                                        class="tm-hotel-import__expand"
                                        :aria-expanded="expanded.includes(view.row.index)"
                                        :aria-label="t('cms.hotels.import.details')"
                                        @click.stop="toggleExpand(view.row.index)"
                                    >
                                        <Icon name="chevron" :size="16" />
                                    </button>
                                </td>
                            </tr>

                            <tr v-if="expanded.includes(view.row.index)" class="tm-hotel-import__detail">
                                <td colspan="7">
                                    <div class="tm-hotel-import__detail-body">
                                        <div v-if="view.row.similar && view.row.action === 'create'" class="tm-hotel-import__similar">
                                            <p>
                                                {{ t('cms.hotels.import.similarText', { name: view.row.similar.name, place: [view.row.similar.resort, view.row.similar.countryLabel].filter(Boolean).join(', ') }) }}
                                                <NuxtLink :to="hotelLink(view.row.similar.id)" target="_blank" class="tm-hotel-import__target">
                                                    {{ t('cms.hotels.import.openCard') }}
                                                    <Icon name="arrow-up-right" :size="12" />
                                                </NuxtLink>
                                            </p>
                                            <div class="tm-hotel-import__choice" role="group">
                                                <Button size="sm" :variant="view.similar ? 'ghost' : 'tinted'" @click="setSimilar(view.row.index, false)">{{ t('cms.hotels.import.asNew') }}</Button>
                                                <Button size="sm" :variant="view.similar ? 'tinted' : 'ghost'" @click="setSimilar(view.row.index, true)">{{ t('cms.hotels.import.asSimilar') }}</Button>
                                            </div>
                                        </div>

                                        <ul v-if="view.row.errors.length || view.row.warnings.length" class="tm-hotel-import__notes">
                                            <li v-for="(note, at) in view.row.errors" :key="`e${at}`" class="is-error">{{ noteText(note) }}</li>
                                            <li v-for="(note, at) in view.row.warnings" :key="`w${at}`" class="is-warn">{{ noteText(note) }}</li>
                                        </ul>

                                        <dl v-if="view.lines.length" class="tm-hotel-import__lines">
                                            <div
                                                v-for="line in view.lines" :key="line.key"
                                                class="tm-hotel-import__line"
                                                :class="{ 'is-skipped': line.skipped, 'is-overwrite': line.overwrite && !line.skipped }"
                                            >
                                                <dt>{{ line.label }}</dt>
                                                <dd :title="line.title">
                                                    <template v-if="line.from"><s>{{ line.from }}</s> → </template>{{ line.to }}
                                                    <span v-if="line.skipped" class="tm-hotel-import__keep">{{ t('cms.hotels.import.keepOld') }}</span>
                                                </dd>
                                            </div>
                                        </dl>

                                        <div v-if="view.chips.length" class="tm-hotel-import__amenities">
                                            <span class="tm-hotel-import__amenities-label">{{ t('cms.hotels.history.fields.amenities') }}</span>
                                            <span
                                                v-for="chip in view.chips" :key="chip.key"
                                                class="tm-hotel-import__chip"
                                                :class="{ 'is-skipped': chip.skipped, 'is-overwrite': chip.overwrite && !chip.skipped }"
                                            >{{ chip.label }}</span>
                                        </div>

                                        <p v-if="view.row.action !== 'invalid' && !view.lines.length && !view.chips.length" class="tm-hotel-import__sub">
                                            {{ t('cms.hotels.import.nothingNewLong') }}
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </div>
        </div>

        <div v-else-if="summary" class="tm-hotel-import">
            <ul class="tm-hotel-import__counts is-done">
                <li><span>{{ t('cms.hotels.import.doneCounts.created') }}</span> <b>{{ summary.created }}</b></li>
                <li><span>{{ t('cms.hotels.import.doneCounts.updated') }}</span> <b>{{ summary.updated }}</b></li>
                <li><span>{{ t('cms.hotels.import.doneCounts.unchanged') }}</span> <b>{{ summary.unchanged }}</b></li>
                <li v-if="summary.failed" class="is-invalid"><span>{{ t('cms.hotels.import.doneCounts.failed') }}</span> <b>{{ summary.failed }}</b></li>
            </ul>

            <p v-if="summary.created" class="tm-hotel-import__sub">{{ t('cms.hotels.import.draftNote') }}</p>

            <div class="tm-hotel-import__scroll">
                <table class="tm-hotel-import__table is-results">
                    <thead>
                        <tr>
                            <th scope="col" class="is-index">№</th>
                            <th scope="col" class="is-hotel">{{ t('cms.hotels.import.columns.hotel') }}</th>
                            <th scope="col" class="is-result">{{ t('cms.hotels.import.columns.result') }}</th>
                            <th scope="col" class="is-open"><span class="sr-only">{{ t('cms.hotels.import.openCard') }}</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="result in summary.results" :key="result.index" class="tm-hotel-import__row is-static">
                            <td class="is-index">{{ result.index + 1 }}</td>
                            <td class="is-hotel"><span class="tm-hotel-import__name">{{ result.name || t('cms.hotels.import.noName') }}</span></td>
                            <td class="is-result">
                                <span class="tm-hotel-import__tag" :class="`is-${result.status}`">{{ resultText(result) }}</span>
                            </td>
                            <td class="is-open">
                                <NuxtLink v-if="result.hotelId" :to="hotelLink(result.hotelId)" target="_blank" class="tm-hotel-import__target">
                                    {{ t('cms.hotels.import.openCard') }}
                                    <Icon name="arrow-up-right" :size="12" />
                                </NuxtLink>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </Modal>
</template>

<script setup lang="ts">
import Modal from '~/shared/components/modal/Modal.vue'
import Checkbox from '~/shared/components/checkbox/Checkbox.vue'
import { IMPORT_MAX_ROWS } from '~/modules/hotels/contracts/hotels'
import type { IHotelImportProps } from './HotelImport.d'
import { ACCEPT, PASTE_PLACEHOLDER } from './HotelImport.config'
import { useHotelImport } from './HotelImport.hooks'

const props = defineProps<IHotelImportProps>()

const open = defineModel<boolean>({ default: false })
const emit = defineEmits<{ done: [] }>()

const { t } = useI18n()

const {
    step, files, pasted, dragging, busy, error, overwrite, summary, expanded, picked,
    pasteError, items, tooMany, pickFiles, drop, removeFile, copyTemplate,
    views, counts, selectable, allPicked, somePicked, toggleAll, toggle, toggleExpand, setSimilar,
    noteText, applied, resultText, hotelLink, confirm, back, confirmLabel, cancelLabel, busyLabel, disabled,
} = useHotelImport(props, open, () => emit('done'))
</script>

<style lang="scss">
@use './_hotel-import.scss';
</style>
