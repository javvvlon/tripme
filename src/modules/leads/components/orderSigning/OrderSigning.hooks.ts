import QRCode from 'qrcode'
import { useLeadsRepository } from '~/modules/leads/repositories'
import type { ITraveller } from '~/modules/account/contracts/account'
import type { IOrderTravellerDraft, IOrderTravellerRaw, IStaffSigning } from '~/modules/leads/contracts/signing'

/**
 * @author Javlon Khalimjonov
 */
let keySeed = 0

const nextKey = (): string => `t${++keySeed}`

export const draftOf = (raw: IOrderTravellerRaw): IOrderTravellerDraft => ({
  key: nextKey(),
  firstName: raw.first_name,
  lastName: raw.last_name,
  birthDate: raw.birth_date ?? '',
  citizenship: raw.citizenship,
  passportNumber: raw.passport_number,
  passportExpiresAt: raw.passport_expires_at ?? '',
  sourceTravellerId: raw.source_traveller_id,
})

export const draftFromProfile = (traveller: ITraveller): IOrderTravellerDraft => ({
  key: nextKey(),
  firstName: traveller.first_name,
  lastName: traveller.last_name,
  birthDate: traveller.birth_date ?? '',
  citizenship: traveller.citizenship ?? '',
  passportNumber: traveller.passport_number ?? '',
  passportExpiresAt: traveller.passport_expires_at ?? '',
  sourceTravellerId: traveller.id,
})

const sameTravellers = (drafts: IOrderTravellerDraft[], raws: IOrderTravellerRaw[]): boolean =>
  JSON.stringify(drafts.map(({ key: _key, ...rest }) => rest)) === JSON.stringify(raws.map(raw => {
    const { key: _key, ...rest } = draftOf(raw)

    return rest
  }))

export const useOrderSigning = (orderId: () => string, emitChanged: () => void) => {
  const { t, locale } = useI18n()
  const { failed, saved } = useToast()
  const config = useRuntimeConfig()
  const repository = useLeadsRepository()

  const view = ref<IStaffSigning | null>(null)
  const loading = ref(true)
  const working = ref<'' | 'travellers' | 'terms' | 'send' | 'remind' | 'withdraw'>('')
  const travellers = ref<IOrderTravellerDraft[]>([])
  const terms = ref('')
  const qr = ref('')
  const operatorTerm = ref('')

  const link = computed(() => `${String(config.public.siteUrl ?? 'https://www.tripme.uz').replace(/\/$/, '')}/${locale.value}/account/orders/${orderId()}/sign`)
  const travellersDirty = computed(() => Boolean(view.value) && !sameTravellers(travellers.value, view.value!.travellers))
  const termsDirty = computed(() => Boolean(view.value) && terms.value.trim() !== view.value!.terms.trim())
  const ready = computed(() => Boolean(view.value) && !view.value!.readiness.length && !travellersDirty.value && !termsDirty.value)

  function adopt(next: IStaffSigning) {
    view.value = next
    travellers.value = next.travellers.map(draftOf)
    terms.value = next.terms
    operatorTerm.value = next.readiness.find(issue => issue.code === 'terms_operator')?.term ?? ''
  }

  async function load() {
    const id = orderId()

    if (!id) return

    loading.value = !view.value

    try {
      adopt(await repository.signing(id))
    }
    catch (e) {
      failed(e)
    }
    finally {
      loading.value = false
    }
  }

  async function run(kind: typeof working.value, work: () => Promise<IStaffSigning>, message: string, changed = false) {
    working.value = kind

    try {
      adopt(await work())
      saved(message)

      if (changed) emitChanged()
    }
    catch (e) {
      const data = e as { status?: number, data?: { code?: string } }

      if (data.status === 422 && data.data?.code === 'not_ready') await load()

      failed(e)
    }
    finally {
      working.value = ''
    }
  }

  const saveTravellers = () => run('travellers', () => repository.saveSigningTravellers(orderId(), travellers.value), t('cms.orders.signing.travellersSaved'), true)
  const saveTerms = () => run('terms', () => repository.saveSigningTerms(orderId(), terms.value), t('cms.orders.signing.termsSaved'), true)
  const send = () => run('send', () => repository.sendSigning(orderId()), t('cms.orders.signing.sentToast'), true)
  const remind = () => run('remind', () => repository.remindSigning(orderId()), t('cms.orders.signing.reminded'))
  const withdraw = () => run('withdraw', () => repository.withdrawSigning(orderId()), t('cms.orders.signing.withdrawn'), true)

  function addTraveller(source?: ITraveller) {
    travellers.value = [...travellers.value, source ? draftFromProfile(source) : {
      key: nextKey(), firstName: '', lastName: '', birthDate: '', citizenship: '', passportNumber: '', passportExpiresAt: '', sourceTravellerId: null,
    }]
  }

  function removeTraveller(key: string) {
    travellers.value = travellers.value.filter(traveller => traveller.key !== key)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link.value)
      saved(t('cms.orders.signing.linkCopied'))
    }
    catch (e) {
      failed(e)
    }
  }

  watch(() => [view.value?.current?.status, link.value] as const, async ([status, url]) => {
    qr.value = status === 'sent' ? await QRCode.toDataURL(url, { margin: 0, width: 336, errorCorrectionLevel: 'M' }).catch(() => '') : ''
  })

  watch(orderId, () => { void load() }, { immediate: true })

  return {
    view, loading, working, travellers, terms, qr, link, operatorTerm, travellersDirty, termsDirty, ready,
    load, saveTravellers, saveTerms, send, remind, withdraw, addTraveller, removeTraveller, copyLink,
  }
}
