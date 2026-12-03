<template>
    <div class="tm-add-email">
        <span class="tm-add-email__label">{{ t('auth.email') }}</span>

        <div class="tm-add-email__box">
            <span class="tm-add-email__empty">{{ t('account.email.empty') }}</span>
            <button type="button" class="tm-add-email__action" @click="start">
                <Icon name="plus" :size="14" :stroke="2.4" />{{ t('account.email.add') }}
            </button>
        </div>

        <Modal
            v-model="open"
            :title="t('account.email.title')"
            :description="t('account.email.text')"
            :confirm-label="t('account.email.confirm')"
            :busy="busy" :disabled="!valid" :error="error"
            size="sm"
            @confirm="save"
        >
            <Input v-model="email" :label="t('auth.email')" :placeholder="t('auth.emailPlaceholder')" type="email" autocomplete="email" />
        </Modal>
    </div>
</template>

<script setup lang="ts">
import Modal from '~/shared/components/modal/Modal.vue'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { useAccountRepository } from '~/modules/account/repositories'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const { t } = useI18n()
const { saved } = useToast()
const { user } = useAuthSession()
const { addEmail } = useAccountRepository()

const open = ref(false)
const busy = ref(false)
const email = ref('')
const error = ref('')

const valid = computed(() => EMAIL.test(email.value.trim()))

watch(email, () => { error.value = '' })

function start() {
    email.value = ''
    error.value = ''
    open.value = true
}

async function save() {
    if (!valid.value || busy.value) return

    busy.value = true

    try {
        user.value = await addEmail(email.value)
        open.value = false
        saved(t('account.email.saved'))
    }
    catch (e) {
        const status = (e as { status?: number }).status

        if (status === 409) error.value = t('account.email.taken')
        else if (status === 400) error.value = t('validation.email')
        else error.value = t('account.email.failed')
    }
    finally {
        busy.value = false
    }
}
</script>

<style lang="scss">
@use '../../../../shared/styles/utils' as *;

.tm-add-email {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;

    &__label {
        color: var(--tm-ink-3);
        font-size: size(14);
        font-weight: 600;
    }

    &__box {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px 12px;
        min-height: 50px;
        padding: 8px 12px 8px 16px;
        border: 1px dashed var(--tm-border-1);
        border-radius: radius('md');
    }

    &__empty {
        color: var(--tm-ink-4);
        font-size: size(15);
    }

    &__action {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 0;
        border: 0;
        background: none;
        color: var(--tm-brand-secondary);
        font-size: size(14);
        font-weight: 700;
        cursor: pointer;

        &:hover { text-decoration: underline; }
    }
}
</style>
