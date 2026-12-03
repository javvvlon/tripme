<template>
    <ol class="tm-auth-steps" :aria-label="t('auth.phoneLogin.stepOf', { current: current + 1, total: steps.length })">
        <li
            v-for="(title, index) in steps" :key="title"
            class="tm-auth-steps__item"
            :class="{ 'is-done': index < current, 'is-current': index === current }"
            :aria-current="index === current ? 'step' : undefined"
        >
            <span class="tm-auth-steps__bar"><span class="tm-auth-steps__fill" /></span>
            <span class="tm-auth-steps__title">{{ title }}</span>
        </li>
    </ol>
</template>

<script setup lang="ts">
import type { IAuthStepsProps } from './AuthSteps.d'

defineProps<IAuthStepsProps>()

const { t } = useI18n()
</script>

<style lang="scss">
@use './_auth-steps.scss';
</style>
