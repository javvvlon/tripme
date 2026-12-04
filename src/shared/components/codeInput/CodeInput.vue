<template>
    <div
        class="tm-code"
        :class="{ 'has-error': invalid, 'is-disabled': disabled, 'is-focused': focused }"
        :style="{ '--tm-code-length': length }"
    >
        <input
            ref="field"
            class="tm-code__field"
            :value="model"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            pattern="[0-9]*"
            :disabled="disabled"
            :aria-label="label"
            :aria-invalid="invalid ? 'true' : undefined"
            :aria-describedby="describedby"
            spellcheck="false"
            @input="onInput"
            @paste="onPaste"
            @focus="onFocus"
            @blur="focused = false"
            @keyup="toEnd"
            @click="toEnd"
        >

        <span
            v-for="index in length" :key="index"
            class="tm-code__box"
            :class="{ 'is-filled': index <= model.length, 'is-active': focused && index === active }"
            aria-hidden="true"
        >{{ model[index - 1] ?? '' }}</span>
    </div>
</template>

<script setup lang="ts">
import type { ICodeInputProps } from './CodeInput.d'

const props = withDefaults(defineProps<ICodeInputProps>(), { length: 6 })

const model = defineModel<string>({ default: '' })
const emit = defineEmits<{ complete: [code: string] }>()

const field = useTemplateRef<HTMLInputElement>('field')
const focused = ref(false)

const active = computed(() => Math.min(model.value.length + 1, props.length))

function toEnd() {
  const element = field.value

  if (element) element.setSelectionRange(element.value.length, element.value.length)
}

function accept(element: HTMLInputElement, text: string) {
  const next = text.replace(/\D/g, '').slice(0, props.length)

  if (element.value !== next) element.value = next

  const grew = next.length > model.value.length

  model.value = next

  if (grew && next.length === props.length) emit('complete', next)
}

function onInput(event: Event) {
  const element = event.target as HTMLInputElement

  accept(element, element.value)
}

function onPaste(event: ClipboardEvent) {
  const pasted = event.clipboardData?.getData('text') ?? ''
  const digits = pasted.replace(/\D/g, '')

  if (!digits) return

  event.preventDefault()
  model.value = ''
  accept(event.target as HTMLInputElement, digits)
}

function onFocus() {
  focused.value = true
  requestAnimationFrame(toEnd)
}

function focus() {
  field.value?.focus()
  toEnd()
}

defineExpose({ focus })
</script>

<style lang="scss">
@use './_code-input.scss';
</style>
