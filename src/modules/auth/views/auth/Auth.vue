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

                    <PhoneLogin v-else-if="byPhone" :signup="signup" :email-fallback="emailLogin" @email="showEmail" />

                    <div v-else-if="closed" role="status">
                        <h1 class="tm-auth__title">{{ t('auth.phoneLogin.phoneTitle') }}</h1>
                        <p class="tm-auth__lead">{{ t('auth.phoneLogin.unavailable') }}</p>
                    </div>

                    <template v-else>
                        <h1 class="tm-auth__title">{{ t('auth.phoneLogin.emailTitle') }}</h1>
                        <p class="tm-auth__lead">{{ t('auth.phoneLogin.emailNote') }}</p>
                        <p v-if="!phoneLogin" class="tm-auth__note">{{ t('auth.phoneLogin.closedNote') }}</p>

                        <EmailLogin />
                    </template>

                    <nav class="tm-auth__links">
                        <NuxtLink :to="localePath('/')" class="tm-auth__back">{{ t('auth.backHome') }}</NuxtLink>
                        <template v-if="ready && canSwitch && !signup">
                            <button v-if="byPhone" type="button" class="tm-auth__switch" @click="showEmail">{{ t('auth.phoneLogin.byEmail') }}</button>
                            <button v-else type="button" class="tm-auth__switch" @click="showPhone">{{ t('auth.phoneLogin.byPhone') }}</button>
                        </template>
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

const { phoneLogin, emailLogin, ready, signup, byPhone, closed, canSwitch, showEmail, showPhone } = useAuth()

useSeoMeta({
  title: () => t(signup.value ? 'auth.signupSeoTitle' : 'auth.seoTitle'),
  robots: 'noindex, nofollow',
})
</script>

<style lang="scss">
@use './_auth.scss';
</style>
