<template>
    <div class="tm-auth">
        <div class="tm-auth__card">
            <div class="tm-auth__panel">
                <NuxtLink :to="localePath('/')">
                    <Logo :width="140" class="tm-auth__logo" />
                </NuxtLink>

                <div class="tm-auth__content">
                    <div v-if="!ready" class="tm-auth__loading">
                        <Spinner />
                    </div>

                    <PhoneLogin v-else-if="byPhone" :email-fallback="emailLogin" @email="showEmail" />

                    <div v-else-if="closed" role="status">
                        <h1 class="tm-auth__title">{{ t('auth.welcome') }}</h1>
                        <p class="tm-auth__lead">{{ t('auth.phoneLogin.unavailable') }}</p>
                    </div>

                    <template v-else>
                        <h1 class="tm-auth__title">{{ t('auth.welcome') }}</h1>
                        <p class="tm-auth__lead">{{ t('auth.lead') }}</p>
                        <p class="tm-auth__note">{{ phoneLogin ? t('auth.phoneLogin.emailNote') : t('auth.phoneLogin.closedNote') }}</p>

                        <EmailLogin />

                        <button v-if="phoneLogin" type="button" class="tm-auth__link tm-auth__mode" @click="showPhone">
                            {{ t('auth.phoneLogin.byPhone') }}
                        </button>
                    </template>

                    <nav class="tm-auth__links">
                        <NuxtLink :to="localePath('/')" class="tm-auth__back">{{ t('auth.backHome') }}</NuxtLink>
                        <NuxtLink v-if="!signedIn && emailLogin" :to="staffLink" class="tm-auth__staff">{{ t('auth.staff.link') }}</NuxtLink>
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
import PhoneLogin from '~/modules/auth/components/phoneLogin/PhoneLogin.vue'
import EmailLogin from '~/modules/auth/components/emailLogin/EmailLogin.vue'
import { AUTH_BANNER } from './Auth.config'
import { useAuth } from './Auth.hooks'

const { t } = useI18n()
const localePath = useLocalePath()

const { phoneLogin, emailLogin, ready, byPhone, closed, staffLink, signedIn, showEmail, showPhone } = useAuth()

useSeoMeta({
  title: () => t('auth.seoTitle'),
  robots: 'noindex, nofollow',
})
</script>

<style lang="scss">
@use './_auth.scss';
</style>
