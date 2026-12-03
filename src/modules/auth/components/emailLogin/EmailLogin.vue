<template>
    <form class="tm-auth__form" novalidate @submit.prevent="submit">
        <Input
            v-model="values.email"
            :label="t('auth.email')"
            :placeholder="t('auth.emailPlaceholder')"
            type="email" autocomplete="username" required
            :error="touched.email ? errors.email : undefined"
            @blur="form.touch('email')"
        />

        <Input
            v-model="values.password"
            :label="t('auth.password')"
            :placeholder="t('auth.passwordPlaceholder')"
            type="password" autocomplete="current-password" required revealable
            :error="touched.password ? errors.password : undefined"
            @blur="form.touch('password')"
        />

        <NuxtLink v-if="canReset" :to="resetLink" class="tm-auth__forgot">{{ t('auth.reset.link') }}</NuxtLink>

        <p v-if="error" class="tm-auth__error" role="alert">{{ error }}</p>

        <Button type="submit" size="lg" block :loading="pending">
            {{ pending ? t('auth.sending') : t('auth.login') }}
        </Button>
    </form>
</template>

<script setup lang="ts">
import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { useAuthLink } from '~/modules/auth/hooks/use-auth-link'
import type { IEmailLoginProps } from './EmailLogin.d'
import { useEmailLogin } from './EmailLogin.hooks'

const props = withDefaults(defineProps<IEmailLoginProps>(), { origin: 'client' })

const { t } = useI18n()

const { form, pending, error, submit } = useEmailLogin()
const { values, errors, touched } = form

const { email: canReset } = useCapabilities()

const resetLink = useAuthLink('/auth/reset', (): Record<string, string> => (props.origin === 'staff' ? { from: 'staff' } : {}))
</script>
