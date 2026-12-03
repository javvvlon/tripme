<template>
    <div class="tm-phone-settings">
        <span class="tm-phone-settings__label">{{ t('account.phone.label') }}</span>

        <div class="tm-phone-settings__box">
            <span class="tm-phone-settings__value" :class="{ 'is-empty': !current }">
                {{ currentLabel || t('account.phone.none') }}
            </span>

            <span v-if="current" class="tm-phone-settings__status" :class="{ 'is-ok': verified }">
                <Icon v-if="verified" name="check" :size="14" />
                {{ verified ? t('account.phone.verified') : t('account.phone.unverified') }}
            </span>

            <span class="tm-phone-settings__actions">
                <button v-if="canConfirm" type="button" class="tm-phone-settings__action" @click="startConfirm">{{ t('account.phone.verify') }}</button>
                <button type="button" class="tm-phone-settings__action" @click="startChange">{{ current ? t('account.phone.change') : t('account.phone.add') }}</button>
            </span>
        </div>

        <p v-if="hint" class="tm-phone-settings__hint">{{ hint }}</p>

        <Modal
            v-model="open"
            :title="title"
            :description="description"
            :confirm-label="confirmLabel"
            :busy="busy" :disabled="!ready" :error="error"
            size="sm"
            @confirm="confirm"
        >
            <PhoneInput
                v-if="step === 'number' && mode === 'change'"
                v-model="draft"
                fixed
                :label="t('auth.phoneLogin.phoneLabel')"
                :error="fieldError || undefined"
            />

            <div v-else-if="step === 'code'" class="tm-phone-settings__code">
                <CodeInput ref="codeInput" v-model="code" :length="codeLength" :label="t('account.phone.code')" :invalid="Boolean(error)" :disabled="busy" @complete="confirm" />

                <div class="tm-phone-settings__resend" aria-live="polite">
                    <span v-if="resendIn > 0" class="tm-phone-settings__wait">
                        <Icon name="clock" :size="16" />
                        {{ t('auth.phoneLogin.resendIn', { time: formatCountdown(resendIn) }) }}
                    </span>
                    <button v-else type="button" class="tm-phone-settings__action" :disabled="busy" @click="resend">{{ t('auth.phoneLogin.resend') }}</button>

                    <button v-if="mode === 'change'" type="button" class="tm-phone-settings__action" :disabled="busy" @click="back">{{ t('auth.phoneLogin.changePhone') }}</button>
                </div>
            </div>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import Modal from '~/shared/components/modal/Modal.vue'
import PhoneInput from '~/shared/components/phoneInput/PhoneInput.vue'
import CodeInput from '~/shared/components/codeInput/CodeInput.vue'
import { formatCountdown } from '~/shared/utils/format'
import type { IPhoneSettingsProps } from './PhoneSettings.d'
import { usePhoneSettings } from './PhoneSettings.hooks'

defineProps<IPhoneSettingsProps>()

const { t } = useI18n()

const {
    open, mode, step, draft, code, codeLength, busy, resendIn,
    current, currentLabel, verified, canConfirm, title, description, fieldError, error, ready, confirmLabel,
    startChange, startConfirm, confirm, resend, back,
} = usePhoneSettings()

const codeInput = useTemplateRef<InstanceType<typeof CodeInput>>('codeInput')

watch([step, busy], ([next, waiting]) => {
    if (next === 'code' && !waiting) nextTick(() => codeInput.value?.focus())
})
</script>

<style lang="scss">
@use './_phone-settings.scss';
</style>
