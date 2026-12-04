<template>
    <nav class="tm-studio-rail" :aria-label="title">
        <h2 class="tm-studio-rail__title">{{ title }}</h2>
        <div class="tm-studio-rail__list">
            <button
                v-for="item in items" :key="item.value"
                type="button"
                class="tm-studio-rail__item"
                :class="{ 'is-on': item.value === model, 'is-live': item.live }"
                :aria-current="item.value === model ? 'true' : undefined"
                @click="model = item.value"
            >
                <span class="tm-studio-rail__icon" :class="`is-${item.value}`" aria-hidden="true">
                    <svg v-if="item.value === 'instagram'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" /></svg>
                    <svg v-else-if="item.value === 'telegram'" viewBox="0 0 24 24" fill="currentColor"><path d="M20.7 4.3 2.9 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.8 5.4c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.2-2.2 4.6 3.4c.8.5 1.4.2 1.6-.8l3-14.1c.3-1.2-.5-1.8-1.6-1.4Zm-3 3.2-8.2 7.4-.3 3.3-1.6-4.9 10.1-5.8Z" /></svg>
                    <Icon v-else :name="item.value === 'video' ? 'film' : 'globe'" :size="16" />
                </span>
                <span class="tm-studio-rail__text">
                    <span class="tm-studio-rail__label">{{ item.label }}</span>
                    <span class="tm-studio-rail__sub">{{ item.sub }}</span>
                    <span v-if="item.status" class="tm-studio-rail__status" :class="{ 'is-live': item.live }">{{ item.status }}</span>
                </span>
            </button>
        </div>
        <p v-if="note" class="tm-studio-rail__note">{{ note }}</p>
    </nav>
</template>

<script setup lang="ts">
import type { StudioChannel } from '../../contracts/marketing'
import type { IStudioRailProps } from './StudioRail.d'

defineProps<IStudioRailProps>()

const model = defineModel<StudioChannel>({ required: true })
</script>

<style lang="scss">
@use './_studio-rail.scss';
</style>
