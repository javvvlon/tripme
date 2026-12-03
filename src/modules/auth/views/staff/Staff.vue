<template>
    <div class="tm-auth">
        <div class="tm-auth__card">
            <div class="tm-auth__panel">
                <NuxtLink :to="localePath('/')">
                    <Logo :width="140" class="tm-auth__logo" />
                </NuxtLink>

                <div class="tm-auth__content">
                    <div v-if="!open" class="tm-auth__loading">
                        <Spinner />
                    </div>

                    <template v-else>
                        <h1 class="tm-auth__title">{{ t('auth.staff.title') }}</h1>
                        <p class="tm-auth__lead">{{ t('auth.staff.lead') }}</p>

                        <EmailLogin origin="staff" />
                    </template>

                    <nav class="tm-auth__links">
                        <NuxtLink :to="localePath('/')" class="tm-auth__back">{{ t('auth.backHome') }}</NuxtLink>
                        <NuxtLink :to="clientLink" class="tm-auth__staff">{{ t('auth.staff.clients') }}</NuxtLink>
                    </nav>
                </div>
            </div>

            <div class="tm-auth__aside" aria-hidden="true">
                <img
                    class="tm-auth__banner"
                    :src="AUTH_BANNER.image" :alt="AUTH_BANNER.alt"
                    :width="AUTH_BANNER.width" :height="AUTH_BANNER.height"
                    fetchpriority="high" decoding="async"
                >
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import EmailLogin from '~/modules/auth/components/emailLogin/EmailLogin.vue'
import { useAuthLink } from '~/modules/auth/hooks/use-auth-link'
import { useEmailLoginGate } from '~/modules/auth/hooks/use-email-login-gate'
import { AUTH_BANNER } from '../auth/Auth.config'

const { t } = useI18n()
const localePath = useLocalePath()

const { open } = useEmailLoginGate()

const clientLink = useAuthLink('/auth')

useSeoMeta({
  title: () => t('auth.staff.seoTitle'),
  robots: 'noindex, nofollow',
})
</script>

<style lang="scss">
@use '../auth/_auth.scss';
</style>
