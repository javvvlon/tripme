<template>
    <section class="tm-profile__card tm-delete-account">
        <h2 class="tm-profile__card-title">{{ t('account.delete.title') }}</h2>
        <p class="tm-delete-account__text">{{ t('account.delete.text') }}</p>
        <div>
            <Button type="button" variant="danger-quiet" @click="start">{{ t('account.delete.action') }}</Button>
        </div>

        <Modal
            v-model="open"
            :title="t('account.delete.confirmTitle')"
            :description="description"
            :confirm-label="byCode && !codeSent ? t('account.delete.sendCode') : t('account.delete.confirm')"
            :busy="busy" :disabled="!ready" :error="error"
            tone="danger" size="sm"
            @confirm="confirm"
        >
            <Input v-if="!byCode" v-model="password" :label="t('account.profile.currentPassword')" type="password" autocomplete="current-password" revealable />

            <CodeInput v-else-if="codeSent" ref="codeInput" v-model="code" :length="codeLength" :label="t('account.delete.code')" :invalid="Boolean(error)" @complete="confirm" />
        </Modal>
    </section>
</template>

<script setup lang="ts">
import Modal from '~/shared/components/modal/Modal.vue'
import CodeInput from '~/shared/components/codeInput/CodeInput.vue'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { usePhoneFailureText } from '~/modules/auth/hooks/use-phone-failure'
import { PhoneLoginError } from '~/modules/auth/models/PhoneLoginError'
import { PhoneLoginFailure } from '~/modules/auth/contracts/auth'
import { useAccountRepository } from '~/modules/account/repositories'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { failed } = useToast()
const { user, logout } = useAuthSession()
const { emailLogin } = useCapabilities()
const { sendDeletionCode, deleteAccount } = useAccountRepository()
const describe = usePhoneFailureText()

const open = ref(false)
const busy = ref(false)
const password = ref('')
const code = ref('')
const codeLength = ref(6)
const codeSent = ref(false)
const error = ref('')

const codeInput = useTemplateRef<InstanceType<typeof CodeInput>>('codeInput')

const byCode = computed(() => !emailLogin.value || !(user.value?.hasPassword() ?? true))

const needsPhone = computed(() => byCode.value && !user.value?.get('phoneVerified'))

const phone = computed(() => user.value?.phoneLabel() ?? '')

const description = computed(() => {
    if (!byCode.value) return t('account.delete.confirmText')
    if (needsPhone.value) return t('account.delete.needPhone')

    return t(codeSent.value ? 'account.delete.codeSent' : 'account.delete.codeIntro', { phone: phone.value })
})

const ready = computed(() => {
    if (!byCode.value) return Boolean(password.value)
    if (needsPhone.value) return false

    return !codeSent.value || code.value.length === codeLength.value
})

watch(code, (next, previous) => {
    if (!previous && next) error.value = ''
})

watch([codeSent, busy], ([sent, waiting]) => {
    if (sent && !waiting) nextTick(() => codeInput.value?.focus())
})

function start() {
    password.value = ''
    code.value = ''
    codeSent.value = false
    error.value = ''
    open.value = true
}

async function sendCode() {
    busy.value = true
    error.value = ''

    try {
        const sent = await sendDeletionCode(locale.value)

        codeLength.value = sent.length
        code.value = ''
        codeSent.value = true
    }
    catch (e) {
        error.value = e instanceof PhoneLoginError ? describe(e, t('auth.phoneLogin.errors.sendFailed')) : t('auth.phoneLogin.errors.sendFailed')
    }
    finally {
        busy.value = false
    }
}

async function remove() {
    busy.value = true
    error.value = ''

    try {
        await deleteAccount(byCode.value ? { code: code.value } : { password: password.value })
        open.value = false
        await logout().catch(() => undefined)
        await navigateTo(localePath('/'))
    }
    catch (e) {
        if (!(e instanceof PhoneLoginError)) {
            failed(e)

            return
        }

        error.value = describe(e, t('auth.phoneLogin.errors.verifyFailed'))
        code.value = ''

        if (e.is(PhoneLoginFailure.CodeExpired, PhoneLoginFailure.TooManyAttempts) || e.get('attemptsLeft') === 0) codeSent.value = false
    }
    finally {
        busy.value = false
    }
}

function confirm() {
    if (busy.value || !ready.value) return

    if (byCode.value && !codeSent.value) void sendCode()
    else void remove()
}
</script>

<style lang="scss">
@use '../../../../shared/styles/utils' as *;

.tm-delete-account {
    &__text {
        margin: 0 0 14px;
        max-width: 60ch;
        color: var(--tm-ink-3);
        font-size: size(14);
        line-height: 1.5;
    }
}
</style>
