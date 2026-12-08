<template>
    <div class="tm-auth">
        <div class="tm-auth__loading">
            <Spinner />
        </div>
    </div>
</template>

<script setup lang="ts">
import { useAuthLink } from '~/modules/auth/hooks/use-auth-link'

/** Old staff sign-in address: everyone signs in on /auth now. */
const signIn = useAuthLink('/auth')

useSeoMeta({ robots: 'noindex, nofollow' })

await navigateTo(signIn.value, { replace: true })
</script>

<style lang="scss">
@use '../auth/_auth.scss';
</style>
