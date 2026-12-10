<template>
    <div class="tm-gift-esims">
        <div class="tm-cms-esim__actions">
            <p class="tm-gift-esims__hint">{{ t('cms.esim.gifts.hint') }}</p>
            <SelectMenu v-model="state" :options="stateOptions" align="right" />
        </div>

        <EditorSkeleton v-if="status === 'pending' && !rows.length" variant="rows" />

        <p v-else-if="!rows.length" class="tm-cms-esim__empty">{{ t('cms.esim.gifts.empty') }}</p>

        <div v-else class="tm-cms-esim__scroll">
            <table class="tm-cms-esim__table">
                <thead>
                    <tr>
                        <th scope="col" class="is-no">{{ t('cms.esim.gifts.columns.order') }}</th>
                        <th scope="col" class="is-date">{{ t('cms.esim.gifts.columns.departure') }}</th>
                        <th scope="col">{{ t('cms.esim.gifts.columns.traveller') }}</th>
                        <th scope="col">{{ t('cms.esim.gifts.columns.esim') }}</th>
                        <th scope="col" class="is-client">{{ t('cms.esim.gifts.columns.manager') }}</th>
                        <th scope="col" class="is-status">{{ t('cms.esim.columns.status') }}</th>
                    </tr>
                </thead>

                <tbody>
                    <tr v-for="row in rows" :key="row.id">
                        <td class="tm-cms-esim__no">
                            <NuxtLink :to="localePath(`/app/orders/${row.order_id}`)" class="tm-gift-esims__order">{{ row.order_ref }}</NuxtLink>
                        </td>
                        <td :class="row.due ? 'tm-gift-esims__due' : 'is-muted'">{{ day(row.check_in) }}</td>
                        <td class="tm-cms-esim__truncate">
                            {{ row.traveller_name || '—' }}
                            <span class="is-muted">· {{ t('cms.orders.gift.traveller', { n: row.traveller }) }}</span>
                        </td>
                        <td class="tm-cms-esim__truncate">{{ [row.country, t('esim.gb', { n: row.data_gb })].filter(Boolean).join(' · ') }}</td>
                        <td class="tm-cms-esim__truncate">{{ row.manager_name || '—' }}</td>
                        <td>
                            <span class="tm-cms-esim__status" :class="tone(row)">{{ statusLabel(row) }}</span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <Pagination
            :page="page" :pages="pages" :total="total" :per-page="perPage"
            @update:page="setPage" @update:per-page="setPerPage"
        />
    </div>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import Pagination from '~/shared/components/pagination/Pagination.vue'
import { useGiftEsims } from './GiftEsims.hooks'

const { t } = useI18n()
const localePath = useLocalePath()

const {
    rows, status, state, stateOptions, day, tone, statusLabel,
    page, pages, total, perPage, setPage, setPerPage,
} = useGiftEsims()
</script>

<style lang="scss">
@use './_gift-esims.scss';
</style>
