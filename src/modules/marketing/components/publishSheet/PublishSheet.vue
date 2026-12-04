<template>
    <Modal
        v-model="open"
        :title="t('cms.marketing.studio.publish.title', { title })"
        :description="t('cms.marketing.studio.publish.lead')"
        :confirm-label="confirmLabel"
        :busy="busy"
        :busy-label="t('cms.marketing.studio.publish.working')"
        :disabled="!ready"
        :size="ModalSize.Medium"
        @confirm="confirm"
    >
        <div class="tm-publish-sheet">
            <section class="tm-publish-sheet__row">
                <Checkbox v-model="telegram" :label="channel ? t('cms.marketing.studio.publish.telegram', { channel }) : t('cms.marketing.studio.publish.telegramPlain')" :class="{ 'is-off': !connected }" />
                <div v-if="connected" class="tm-publish-sheet__sub">
                    <div class="tm-publish-sheet__seg" role="group" :aria-label="t('cms.marketing.studio.publish.what')">
                        <button type="button" :class="{ 'is-on': kind === 'photo' }" :aria-pressed="kind === 'photo'" :disabled="!telegram" @click="kind = 'photo'">{{ t('cms.marketing.studio.publish.photo') }}</button>
                        <button type="button" :class="{ 'is-on': kind === 'video' }" :aria-pressed="kind === 'video'" :disabled="!telegram || !videoReady" @click="kind = 'video'">{{ t('cms.marketing.studio.publish.video') }}</button>
                    </div>
                </div>
                <p v-else class="tm-publish-sheet__note">{{ t('cms.marketing.botOff') }}</p>
            </section>

            <section class="tm-publish-sheet__row">
                <span class="tm-publish-sheet__label">{{ t('cms.marketing.studio.publish.files') }}</span>
                <div class="tm-publish-sheet__chips">
                    <Checkbox v-for="item in formats" :key="item.value" v-model="chosen[item.value]" :label="item.label" />
                    <Checkbox v-if="videoReady" v-model="video" :label="videoLabel" />
                </div>
            </section>

            <section class="tm-publish-sheet__row is-link">
                <span class="tm-publish-sheet__link">
                    <span class="tm-publish-sheet__label">{{ t('cms.marketing.studio.publish.link') }}</span>
                    <span class="tm-publish-sheet__url">{{ link }}</span>
                </span>
                <Button size="sm" variant="tinted" icon="copy" @click="emit('copy', link)">{{ t('cms.marketing.copy') }}</Button>
            </section>

            <p v-if="history.length" class="tm-publish-sheet__history">{{ t('cms.marketing.studio.publish.history', { list: history.join(', ') }) }}</p>
        </div>
    </Modal>
</template>

<script setup lang="ts">
import Modal from '~/shared/components/modal/Modal.vue'
import { ModalSize } from '~/shared/components/modal/Modal.config'
import Checkbox from '~/shared/components/checkbox/Checkbox.vue'
import type { AdFormat } from '../../contracts/marketing'
import type { IPublishSheetEmits, IPublishSheetProps } from './PublishSheet.d'

const props = defineProps<IPublishSheetProps>()

const emit = defineEmits<IPublishSheetEmits>()

const open = defineModel<boolean>({ default: false })

const { t } = useI18n()

const telegram = ref(false)
const kind = ref<'photo' | 'video'>('photo')
const chosen = reactive<Record<AdFormat, boolean>>({ story: true, post: true, square: false })
const video = ref(false)

watch(open, (next) => {
    if (!next) return

    telegram.value = props.connected
    kind.value = 'photo'
})

const files = computed(() => props.formats.filter(item => chosen[item.value]).map(item => item.value))

const sending = computed(() => telegram.value && props.connected)

const downloading = computed(() => files.value.length > 0 || (video.value && props.videoReady))

const ready = computed(() => sending.value || downloading.value)

const confirmLabel = computed(() => {
    if (sending.value && downloading.value) return t('cms.marketing.studio.publish.both')
    if (sending.value) return t('cms.marketing.studio.publish.send')

    return t('cms.marketing.studio.publish.download')
})

const confirm = () => emit('confirm', {
    telegram: sending.value ? kind.value : null,
    formats: files.value,
    video: video.value && props.videoReady,
})
</script>

<style lang="scss">
@use './_publish-sheet.scss';
</style>
