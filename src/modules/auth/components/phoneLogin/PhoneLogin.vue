<template>
    <div ref="root" class="tm-phone-login">
        <AuthSteps :steps="stepTitles" :current="stepIndex" />

        <form v-if="step === 'phone'" class="tm-auth__form" novalidate @submit.prevent="requestCode">
            <header class="tm-phone-login__head">
                <h1 class="tm-auth__title">{{ t('auth.phoneLogin.phoneTitle') }}</h1>
                <p class="tm-phone-login__lead">{{ t('auth.phoneLogin.phoneLead') }}</p>
            </header>

            <PhoneInput
                :id="phoneId"
                v-model="phone"
                fixed
                :label="t('auth.phoneLogin.phoneLabel')"
                :error="phoneFieldError || undefined"
            />

            <p v-if="phoneMessage" class="tm-auth__error" role="alert">{{ phoneMessage }}</p>

            <Button type="submit" size="lg" block :loading="pending" :disabled="!canSend">
                {{ t('auth.phoneLogin.getCode') }}
            </Button>

            <template v-if="emailFallback">
                <Button v-if="smsDown" type="button" variant="secondary" size="lg" block @click="emit('email')">
                    {{ t('auth.phoneLogin.byEmail') }}
                </Button>

                <p v-else class="tm-phone-login__aside">
                    {{ t('auth.phoneLogin.foreign') }}
                    <button type="button" class="tm-phone-login__link" @click="emit('email')">{{ t('auth.phoneLogin.byEmail') }}</button>
                </p>
            </template>
        </form>

        <form v-else-if="step === 'code'" class="tm-auth__form" novalidate @submit.prevent="verify">
            <header class="tm-phone-login__head">
                <h1 class="tm-auth__title">{{ t('auth.phoneLogin.codeTitle') }}</h1>
                <p class="tm-phone-login__lead">
                    <i18n-t keypath="auth.phoneLogin.codeSent" tag="span" scope="global">
                        <template #phone><strong class="tm-phone-login__phone">{{ sentLabel }}</strong></template>
                    </i18n-t>
                    {{ ' ' }}
                    <button type="button" class="tm-phone-login__link" @click="changePhone">{{ t('auth.phoneLogin.changePhone') }}</button>
                </p>
            </header>

            <div class="tm-phone-login__code">
                <CodeInput
                    ref="codeInput"
                    v-model="code"
                    :length="codeLength"
                    :label="t('auth.phoneLogin.codeLabel')"
                    :invalid="codeInvalid"
                    :disabled="pending"
                    :describedby="codeMessage ? codeErrorId : undefined"
                    @complete="verify"
                />

                <p v-if="codeMessage" :id="codeErrorId" class="tm-phone-login__error" role="alert">{{ codeMessage }}</p>
            </div>

            <ConsentCheck v-if="consentNeeded" v-model="consent" terms />

            <div class="tm-phone-login__resend" aria-live="polite">
                <span v-if="resendIn > 0" class="tm-phone-login__wait">
                    <Icon name="clock" :size="16" />
                    {{ t('auth.phoneLogin.resendIn', { time: formatCountdown(resendIn) }) }}
                </span>
                <button v-else type="button" class="tm-phone-login__link" :disabled="resending" @click="onResend">
                    {{ t('auth.phoneLogin.resend') }}
                </button>
            </div>

            <Button type="submit" size="lg" block :loading="pending" :disabled="!codeComplete || (consentNeeded && !consent)">
                {{ t('auth.phoneLogin.confirm') }}
            </Button>

            <Button v-if="smsDown && emailFallback" type="button" variant="secondary" size="lg" block @click="emit('email')">
                {{ t('auth.phoneLogin.byEmail') }}
            </Button>

            <p class="tm-phone-login__note">
                <Icon name="shield" :size="16" />
                {{ t('auth.phoneLogin.codeNote') }}
            </p>
        </form>

        <form v-else class="tm-auth__form" novalidate @submit.prevent="saveAbout">
            <header class="tm-phone-login__head">
                <h1 class="tm-auth__title">{{ t('auth.phoneLogin.aboutTitle') }}</h1>
                <p class="tm-phone-login__lead">{{ t(askEmail ? 'auth.phoneLogin.aboutLead' : 'auth.phoneLogin.aboutLeadShort') }}</p>
            </header>

            <div class="tm-auth__row">
                <Input
                    v-model="aboutValues.firstName"
                    :label="t('auth.firstName')"
                    autocomplete="given-name" required
                    :error="aboutTouched.firstName ? aboutErrors.firstName : undefined"
                    @blur="about.touch('firstName')"
                />

                <Input
                    v-model="aboutValues.lastName"
                    :label="t('auth.lastName')"
                    autocomplete="family-name" required
                    :error="aboutTouched.lastName ? aboutErrors.lastName : undefined"
                    @blur="about.touch('lastName')"
                />
            </div>

            <Input
                v-if="askEmail"
                v-model="aboutValues.email"
                :label="t('auth.email')"
                :placeholder="t('auth.emailPlaceholder')"
                :hint="t('auth.phoneLogin.emailOptional')"
                type="email" autocomplete="email"
                :error="aboutTouched.email ? aboutErrors.email : undefined"
                @blur="about.touch('email')"
            />

            <p v-if="aboutError" class="tm-auth__error" role="alert">{{ aboutError }}</p>

            <Button type="submit" size="lg" block :loading="pending">
                {{ t('auth.phoneLogin.continue') }}
            </Button>
        </form>
    </div>
</template>

<script setup lang="ts">
import PhoneInput from '~/shared/components/phoneInput/PhoneInput.vue'
import CodeInput from '~/shared/components/codeInput/CodeInput.vue'
import AuthSteps from '~/modules/auth/components/authSteps/AuthSteps.vue'
import { formatCountdown } from '~/shared/utils/format'
import { PHONE_LOGIN_STEPS } from './PhoneLogin.config'
import type { IPhoneLoginEmits, IPhoneLoginProps } from './PhoneLogin.d'
import { usePhoneLogin } from './PhoneLogin.hooks'

const props = withDefaults(defineProps<IPhoneLoginProps>(), { emailFallback: false })

const emit = defineEmits<IPhoneLoginEmits>()

const { t } = useI18n()

const {
    step, stepIndex, phone, consent, code, codeLength, sentLabel, about, askEmail,
    pending, resending, resendIn, canSend, codeComplete, codeInvalid, consentNeeded, smsDown,
    phoneFieldError, phoneMessage, codeMessage, aboutError,
    requestCode, verify, resend, changePhone, saveAbout,
} = usePhoneLogin(() => props.emailFallback)

const { values: aboutValues, errors: aboutErrors, touched: aboutTouched } = about

const root = useTemplateRef<HTMLElement>('root')
const codeInput = useTemplateRef<InstanceType<typeof CodeInput>>('codeInput')

const phoneId = useId()
const codeErrorId = useId()

const stepTitles = computed(() => PHONE_LOGIN_STEPS.map(name => t(`auth.phoneLogin.steps.${name}`)))

function focusStep() {
    if (step.value === 'phone') document.getElementById(phoneId)?.focus()
    else if (step.value === 'code') codeInput.value?.focus()
    else root.value?.querySelector<HTMLInputElement>('.tm-auth__row input')?.focus()
}

async function onResend() {
    if (await resend()) codeInput.value?.focus()
}

watch(step, () => nextTick(focusStep))

watch(pending, (busy) => {
    if (!busy && step.value === 'code' && !consentNeeded.value) nextTick(() => codeInput.value?.focus())
})

onMounted(() => nextTick(focusStep))
</script>

<style lang="scss">
@use './_phone-login.scss';
</style>
