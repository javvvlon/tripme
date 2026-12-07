<template>
    <Tooltip :text="label" align="end">
        <button
            type="button" class="tm-delete-button"
            :aria-label="label"
            :aria-busy="busy || undefined"
            :disabled="busy"
            @click.stop="emit('click')"
            @keydown.enter.stop
        >
            <Spinner v-if="busy" :size="14" />
            <Icon v-else name="trash" :size="16" />
        </button>
    </Tooltip>
</template>

<script setup lang="ts">
import Spinner from '~/shared/components/spinner/Spinner.vue'
import Tooltip from '~/shared/components/tooltip/Tooltip.vue'
import type { IDeleteButtonEmits, IDeleteButtonProps } from './DeleteButton.d'

defineProps<IDeleteButtonProps>()

const emit = defineEmits<IDeleteButtonEmits>()
</script>

<style lang="scss">
@use './_delete-button.scss';
</style>
