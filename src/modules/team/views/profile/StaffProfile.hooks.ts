import { useAccountRepository } from '~/modules/account/repositories'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { useCapabilities } from '~/modules/auth/hooks/use-capabilities'
import { MIN_PASSWORD_LENGTH } from '~/modules/auth/views/auth/Auth.config'
import type { IPasswordDraft, IProfileDraft } from '~/modules/account/contracts/account'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useStaffProfile = () => {
  const { t } = useI18n()
  const { failed, saved } = useToast()
  const { user } = useAuthSession()
  const { emailLogin } = useCapabilities()
  const { updateProfile, changePassword } = useAccountRepository()

  const details = reactive<IProfileDraft>({
    firstName: user.value?.get('firstName') ?? '',
    lastName: user.value?.get('lastName') ?? '',
  })

  const detailsForm = useValidation(details, {
    firstName: [required()],
  })

  const savingDetails = ref(false)

  async function saveDetails() {
    if (!detailsForm.validate()) return

    savingDetails.value = true

    try {
      user.value = await updateProfile(details)
      saved(t('account.profile.saved'))
    }
    catch (e) {
      failed(e, t('account.profile.saveFailed'))
    }
    finally {
      savingDetails.value = false
    }
  }

  const password = reactive<IPasswordDraft>({ current: '', next: '', confirm: '' })

  const passwordForm = useValidation(password, {
    current: [required()],
    next: [required(), minLength(MIN_PASSWORD_LENGTH)],
    confirm: [required(), sameAs<IPasswordDraft>('next')],
  })

  const savingPassword = ref(false)

  async function savePassword() {
    if (!passwordForm.validate()) return

    savingPassword.value = true

    try {
      await changePassword(password)

      password.current = ''
      password.next = ''
      password.confirm = ''
      passwordForm.reset()

      saved(t('account.profile.passwordChanged'))
    }
    catch (e) {
      failed(e, t('account.profile.passwordFailed'))
    }
    finally {
      savingPassword.value = false
    }
  }

  const fullName = computed(() => [details.firstName, details.lastName].map(part => part.trim()).filter(Boolean).join(' '))

  const initials = computed(() => fullName.value.split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toUpperCase())

  const contact = computed(() => (user.value?.hasEmail() ? user.value.get('email').trim() : user.value?.phoneLabel() ?? ''))

  return {
    user, fullName, initials, contact, emailLogin,
    details, detailsForm, savingDetails, saveDetails,
    password, passwordForm, savingPassword, savePassword,
  }
}
