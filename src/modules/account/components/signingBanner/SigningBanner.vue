<template>
    <section v-if="state === 'sent' || state === 'signed'" class="tm-signing-banner" :class="`is-${state}`">
        <span class="tm-signing-banner__mark" aria-hidden="true">
            <Icon :name="state === 'signed' ? 'check' : 'pencil'" :size="18" />
        </span>
        <span class="tm-signing-banner__text">
            <strong>{{ t(`account.sign.banner.${state}.title`) }}</strong>
            <span>{{ t(`account.sign.banner.${state}.text`) }}</span>
        </span>
        <Button :to="localePath(`/account/orders/${orderId}/sign`)" :variant="state === 'signed' ? 'secondary' : 'primary'" size="sm">
            {{ t(`account.sign.banner.${state}.action`) }}
        </Button>
    </section>
</template>

<script setup lang="ts">
import Button from '~/shared/components/button/Button.vue'
import Icon from '~/shared/components/icon/Icon.vue'
import { useAccountRepository } from '~/modules/account/repositories'
import type { ClientSigningState } from '~/modules/account/contracts/signing'
import type { ISigningBannerProps } from './SigningBanner.d'

const props = defineProps<ISigningBannerProps>()

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { signing } = useAccountRepository()

const state = ref<ClientSigningState | null>(null)

watch(() => props.orderId, async (id) => {
    state.value = null

    if (!id) return

    try {
        state.value = (await signing(id, locale.value)).state
    }
    catch {
        state.value = null
    }
}, { immediate: true })
</script>

<style lang="scss">
@use './_signing-banner.scss';
</style>
