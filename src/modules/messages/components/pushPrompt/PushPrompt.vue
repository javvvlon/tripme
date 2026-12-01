<template>
    <section v-if="mode === 'banner'" class="tm-push-prompt" :aria-label="t('messages.push.title')">
        <span class="tm-push-prompt__icon" aria-hidden="true"><Icon name="bell" :size="18" /></span>
        <span class="tm-push-prompt__text">
            <strong>{{ t('messages.push.title') }}</strong>
            <span>{{ t(audience === 'staff' ? 'messages.push.staff' : 'messages.push.client') }}</span>
        </span>
        <span class="tm-push-prompt__actions">
            <Button size="sm" :loading="busy" @click="turnOn">{{ t('messages.push.enable') }}</Button>
            <Button size="sm" variant="quiet" :disabled="busy" @click="dismiss">{{ t('messages.push.later') }}</Button>
        </span>
    </section>

    <p v-else-if="mode === 'line'" class="tm-push-prompt__line" role="status">
        <Icon name="bell" :size="14" />
        <template v-if="state === 'on'">
            <span>{{ t('messages.push.on') }}</span>
            <button type="button" class="tm-push-prompt__link" :disabled="busy" @click="turnOff">{{ t('messages.push.off') }}</button>
        </template>
        <template v-else-if="state === 'blocked'">
            <span>{{ t('messages.push.blocked') }}</span>
        </template>
        <template v-else>
            <span>{{ t('messages.push.offState') }}</span>
            <button type="button" class="tm-push-prompt__link" :disabled="busy" @click="turnOn">{{ t('messages.push.enable') }}</button>
        </template>
    </p>
</template>

<script setup lang="ts">
import { useWebPush } from '~/modules/messages/hooks/use-web-push'
import type { IPushPromptProps } from './PushPrompt.d'

defineProps<IPushPromptProps>()

const { t } = useI18n()
const { fail } = useToast()
const { state, dismissed, enable, disable, dismiss } = useWebPush()

const busy = ref(false)
const tried = ref(false)

const mode = computed<'banner' | 'line' | null>(() => {
    if (state.value === 'prompt') return dismissed.value ? 'line' : 'banner'
    if (state.value === 'on') return 'line'
    if (state.value === 'blocked' && tried.value) return 'line'

    return null
})

async function turnOn() {
    busy.value = true
    tried.value = true

    try {
        await enable()
    }
    catch {
        fail(t('messages.push.failed'))
    }
    finally {
        busy.value = false
    }
}

async function turnOff() {
    busy.value = true

    try {
        await disable()
        dismiss()
    }
    finally {
        busy.value = false
    }
}
</script>

<style lang="scss">
@use './_push-prompt.scss';
</style>
