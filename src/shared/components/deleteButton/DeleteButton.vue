<template>
    <Tooltip :text="blocked || label" align="end">
        <button
            type="button" class="tm-delete-button"
            :class="{ 'is-blocked': blocked }"
            :aria-label="blocked ? `${label}. ${blocked}` : label"
            :aria-busy="busy || undefined"
            :aria-disabled="blocked ? 'true' : undefined"
            :disabled="busy"
            @click.stop="!blocked && emit('click')"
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
