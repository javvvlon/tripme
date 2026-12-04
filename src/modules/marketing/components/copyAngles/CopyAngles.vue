<template>
    <div class="tm-copy-angles">
        <AiGlow :active="busy" :label="t('cms.marketing.writingVersions')" class="tm-copy-angles__glow">
            <div v-if="busy" class="tm-copy-angles__chips">
                <span v-for="n in 4" :key="n" class="tm-copy-angles__chip is-ghost" :style="{ '--delay': `${n * 120}ms` }" />
            </div>
            <div v-else :key="generation" class="tm-copy-angles__chips" role="radiogroup" :aria-label="t('cms.marketing.versions')">
                <button
                    v-for="(variant, index) in variants" :key="`${generation}-${index}`"
                    type="button" role="radio"
                    class="tm-copy-angles__chip"
                    :class="{ 'is-on': applying === null && isPicked(variant), 'is-applying': applying === index }"
                    :aria-checked="applying === null ? isPicked(variant) : applying === index"
                    :aria-busy="applying === index || undefined"
                    :disabled="applying !== null && applying !== index"
                    @click="applying === null && !isPicked(variant) && emit('pick', index)"
                >
                    {{ variant.angle ? t(`cms.marketing.angles.${variant.angle}`) : t('cms.marketing.template') }}
                </button>
            </div>
        </AiGlow>
        <p v-if="current?.intro" class="tm-copy-angles__intro">{{ withoutEmoji(current.intro) }}</p>
    </div>
</template>

<script setup lang="ts">
import AiGlow from '../aiGlow/AiGlow.vue'
import { withoutEmoji } from '../../helpers/ad'
import type { IAdCopy } from '../../contracts/marketing'
import type { ICopyAnglesEmits, ICopyAnglesProps } from './CopyAngles.d'

const props = defineProps<ICopyAnglesProps>()

const emit = defineEmits<ICopyAnglesEmits>()

const { t } = useI18n()

const applying = computed(() => props.picking ?? null)

const isPicked = (variant: IAdCopy) => Boolean(props.current)
    && variant.intro === props.current!.intro
    && variant.headline === props.current!.headline
    && variant.kicker === props.current!.kicker
</script>

<style lang="scss">
@use './_copy-angles.scss';
</style>
