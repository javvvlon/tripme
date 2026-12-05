<template>
    <div v-if="photos.length" class="tm-hotel-gallery" :class="{ 'is-compact': compact, 'is-single': photos.length < 3 }">
        <button
            v-for="(photo, index) in shown" :key="photo.url"
            type="button"
            class="tm-hotel-gallery__tile"
            :class="{ 'is-main': index === 0 }"
            :aria-label="t('hotel.gallery.open', { n: index + 1, total: photos.length })"
            @click="open(index)"
        >
            <img :src="photo.url" :alt="photo.caption || name" :loading="index === 0 ? 'eager' : 'lazy'">
            <span v-if="index === shown.length - 1 && photos.length > shown.length" class="tm-hotel-gallery__more">
                <Icon name="image" :size="16" />{{ t('hotel.gallery.all', { n: photos.length }) }}
            </span>
        </button>

        <Teleport to="body">
            <div v-if="current !== null" class="tm-hotel-gallery__viewer" role="dialog" aria-modal="true" :aria-label="name" @keydown.esc="close" @keydown.left="step(-1)" @keydown.right="step(1)">
                <button ref="closer" type="button" class="tm-hotel-gallery__close" :aria-label="t('hotel.gallery.close')" @click="close">
                    <Icon name="close" :size="20" />
                </button>
                <button type="button" class="tm-hotel-gallery__nav is-prev" :aria-label="t('hotel.gallery.prev')" @click="step(-1)">
                    <Icon name="chevron-left" :size="24" />
                </button>
                <figure class="tm-hotel-gallery__figure">
                    <img :src="photos[current]!.url" :alt="photos[current]!.caption || name">
                    <figcaption>
                        <span>{{ photos[current]!.caption }}</span>
                        <span class="tm-hotel-gallery__count">{{ current + 1 }} / {{ photos.length }}</span>
                    </figcaption>
                </figure>
                <button type="button" class="tm-hotel-gallery__nav is-next" :aria-label="t('hotel.gallery.next')" @click="step(1)">
                    <Icon name="chevron-right" :size="24" />
                </button>
            </div>
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import type { IHotelGalleryProps } from './HotelGallery.d'

const props = defineProps<IHotelGalleryProps>()

const { t } = useI18n()

const shown = computed(() => props.photos.slice(0, props.compact ? 3 : 5))

const current = ref<number | null>(null)
const closer = ref<HTMLButtonElement | null>(null)

function open(index: number) {
    current.value = index
    void nextTick(() => closer.value?.focus())
}

const close = () => { current.value = null }

const step = (delta: number) => {
    if (current.value === null) return

    current.value = (current.value + delta + props.photos.length) % props.photos.length
}
</script>

<style lang="scss">
@use './_hotel-gallery.scss';
</style>
