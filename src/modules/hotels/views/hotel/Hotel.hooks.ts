import { useHotelsRepository } from '~/modules/hotels/repositories'
import { HOTEL_LOCALES, MAX_PHOTOS, MAX_TOP_AMENITIES } from '~/modules/hotels/contracts/hotels'
import type { HotelLocale, HotelSection, IAmenityDef, ICountry, IHotelDraft, IHotelPhoto, PhotoCategory } from '~/modules/hotels/contracts/hotels'
import type { IHotelCard, IHotelConflict } from '~/modules/hotels/models/Hotel'
import { Modal } from '~/shared/services/ui/modals'
import type { IGalleryResult } from '~/shared/components/mediaLibrary/MediaLibrary.d'
import { CHECK_SECTION, checksOf, missingOf, parsePoint, problemsOf } from './Hotel.config'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
type SaveState = 'idle' | 'saving' | 'saved' | 'error' | 'conflict'

type Busy = '' | 'publish' | 'unpublish' | 'archive' | 'restore' | 'upload'

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

const snapshot = (draft: IHotelDraft): Record<string, string> =>
  Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, JSON.stringify(value)]))

const plain = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)) as T)

export const useHotelEditor = () => {
  const { t } = useI18n()
  const route = useRoute()
  const localePath = useLocalePath()
  const modal = useModal()
  const { ask } = useConfirm()
  const { failed, saved: cheer } = useToast()
  const { mediaLibrary } = useMediaLibrary()
  const repository = useHotelsRepository()

  const id = computed(() => String(route.params.id ?? ''))

  const card = shallowRef<IHotelCard | null>(null)
  const draft = reactive<IHotelDraft>({} as IHotelDraft)
  const ready = ref(false)
  const loadError = ref(false)
  const section = ref<HotelSection>('main')
  const locale = ref<HotelLocale>('ru')
  const saveState = ref<SaveState>('idle')
  const busy = ref<Busy>('')
  const amenities = ref<IAmenityDef[]>([])
  const countries = ref<ICountry[]>([])
  const savedAt = ref<Date | null>(null)
  const historyVersion = ref(0)
  const lastSaved = shallowRef<Record<string, string>>({})
  const conflict = shallowRef<IHotelConflict | null>(null)

  let saving: Promise<boolean> | null = null

  function adopt(next: IHotelCard, replaceDraft: boolean) {
    card.value = next

    if (replaceDraft) {
      Object.assign(draft, plain(next.draft))
      lastSaved.value = snapshot(next.draft)

      return
    }

    const current = snapshot(draft)
    const server = snapshot(next.draft)
    const known = { ...lastSaved.value }

    for (const key of Object.keys(server)) {
      if (current[key] !== known[key] || server[key] === known[key]) continue

      ;(draft as unknown as Record<string, unknown>)[key] = JSON.parse(server[key]!)
      known[key] = server[key]!
    }

    lastSaved.value = known
  }

  async function load() {
    try {
      const [loaded, options] = await Promise.all([repository.one(id.value), repository.options()])

      amenities.value = options.amenities
      countries.value = options.countries
      adopt(loaded, true)
      ready.value = true
    }
    catch {
      loadError.value = true
    }
  }

  onMounted(load)

  const changedKeys = computed(() => {
    if (!ready.value) return []

    const current = snapshot(draft)

    return Object.keys(current).filter(key => current[key] !== lastSaved.value[key])
  })

  const dirty = computed(() => changedKeys.value.length > 0)

  async function save(force = false): Promise<boolean> {
    if (saving) return saving

    const keys = changedKeys.value

    if (!keys.length || !card.value) return true

    const sent = snapshot(draft)
    const changed = Object.fromEntries(keys.map(key => [key, JSON.parse(sent[key]!)])) as Partial<IHotelDraft>
    const base = Object.fromEntries(keys.filter(key => key in lastSaved.value).map(key => [key, JSON.parse(lastSaved.value[key]!)])) as Partial<IHotelDraft>

    saveState.value = 'saving'
    saving = Promise.resolve()
      .then(() => repository.update(id.value, changed, base, force))
      .then((next) => {
        conflict.value = null
        lastSaved.value = { ...lastSaved.value, ...Object.fromEntries(keys.map(key => [key, sent[key]!])) }
        adopt(next, false)
        saveState.value = 'saved'
        savedAt.value = new Date()
        historyVersion.value++

        return true
      })
      .catch((caught) => {
        const clash = repository.conflictIn(caught)

        if (clash) {
          conflict.value = clash
          saveState.value = 'conflict'

          return false
        }

        saveState.value = 'error'
        failed(caught, t('cms.hotels.editor.saveFailed'))

        return false
      })
      .finally(() => {
        saving = null
      })

    return saving
  }

  function takeTheirs() {
    const clash = conflict.value

    if (!clash) return

    const theirs = snapshot(clash.card.draft)
    const known = { ...lastSaved.value }

    for (const key of clash.fields) {
      ;(draft as unknown as Record<string, unknown>)[key] = JSON.parse(theirs[key]!)
      known[key] = theirs[key]!
    }

    lastSaved.value = known
    conflict.value = null
    saveState.value = 'idle'
    adopt(clash.card, false)
    historyVersion.value++
  }

  async function keepMine() {
    if (!conflict.value) return

    await save(true)
  }

  function onKey(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      void save()
    }
  }

  function onUnload(event: BeforeUnloadEvent) {
    if (!dirty.value) return

    event.preventDefault()
    event.returnValue = ''
  }

  onMounted(() => {
    window.addEventListener('keydown', onKey)
    window.addEventListener('beforeunload', onUnload)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('beforeunload', onUnload)
  })

  onBeforeRouteLeave(async () => {
    if (!dirty.value) return true

    return ask({
      title: t('cms.hotels.editor.leaveTitle'),
      description: t('cms.hotels.editor.leaveLead'),
      confirmLabel: t('cms.hotels.editor.leave'),
      cancelLabel: t('cms.hotels.editor.stay'),
    })
  })

  async function run(kind: Exclude<Busy, '' | 'upload'>) {
    busy.value = kind

    try {
      if (!(await save())) return

      adopt(await repository.act(kind, id.value), false)
      historyVersion.value++

      if (kind === 'publish') cheer(t('cms.hotels.editor.publishedToast'))
    }
    catch (caught) {
      failed(caught, t('cms.hotels.editor.actionFailed'))
    }
    finally {
      busy.value = ''
    }
  }

  const publish = () => run('publish')
  const unpublish = () => run('unpublish')
  const restore = () => run('restore')

  async function archive() {
    const confirmed = await ask({
      title: t('cms.hotels.editor.archiveTitle'),
      description: t('cms.hotels.editor.archiveLead'),
      subject: draft.name,
      confirmLabel: t('cms.hotels.editor.archive'),
      tone: 'default',
    })

    if (confirmed) await run('archive')
  }

  const checks = computed(() => (ready.value ? checksOf(draft) : null))
  const missing = computed(() => (ready.value ? missingOf(draft) : []))
  const problems = computed(() => (ready.value ? problemsOf(draft) : []))
  const goTo = (check: keyof typeof CHECK_SECTION) => { section.value = CHECK_SECTION[check] }

  const setNumber = (key: 'stars' | 'airportKm' | 'transferMin' | 'openedYear' | 'renovatedYear' | 'beachM' | 'territoryHa', value: string | number) => {
    const text = String(value).trim().replace(',', '.')
    const number = Number(text)

    draft[key] = text === '' || !Number.isFinite(number) ? null : number
  }

  const pointText = ref('')

  watch(() => [draft.lat, draft.lng], ([lat, lng]) => {
    pointText.value = lat !== null && lat !== undefined && lng !== null && lng !== undefined ? `${lat}, ${lng}` : ''
  }, { immediate: true })

  const pointError = ref('')

  function applyPoint() {
    if (!pointText.value.trim()) {
      draft.lat = null
      draft.lng = null
      pointError.value = ''

      return
    }

    const point = parsePoint(pointText.value)

    pointError.value = point ? '' : t('cms.hotels.editor.pointInvalid')

    if (point) Object.assign(draft, point)
  }

  const altName = ref('')

  function addAltName() {
    const name = altName.value.trim()

    if (name && !draft.altNames.includes(name)) draft.altNames.push(name)

    altName.value = ''
  }

  const removeAltName = (name: string) => { draft.altNames = draft.altNames.filter(item => item !== name) }

  const toggleList = (list: 'suitsFor', value: string) => {
    draft[list] = draft[list].includes(value) ? draft[list].filter(item => item !== value) : [...draft[list], value]
  }

  function toggleAmenity(def: IAmenityDef) {
    if (def.key in draft.amenities) {
      const { [def.key]: _gone, ...rest } = draft.amenities

      draft.amenities = rest
      draft.topAmenities = draft.topAmenities.filter(key => key !== def.key)
    }
    else {
      draft.amenities = { ...draft.amenities, [def.key]: true }
    }
  }

  function setAmenityValue(def: IAmenityDef, value: string | number) {
    const text = String(value).trim()

    if (def.value === 'count') {
      const count = Math.round(Number(text))

      draft.amenities = { ...draft.amenities, [def.key]: Number.isFinite(count) && count > 0 ? count : true }
    }
    else {
      draft.amenities = { ...draft.amenities, [def.key]: text || true }
    }
  }

  function toggleTop(key: string) {
    if (draft.topAmenities.includes(key)) draft.topAmenities = draft.topAmenities.filter(item => item !== key)
    else if (draft.topAmenities.length < MAX_TOP_AMENITIES && key in draft.amenities) draft.topAmenities = [...draft.topAmenities, key]
  }

  const addPhotos = (urls: string[]) => {
    const known = new Set(draft.photos.map(photo => photo.url))
    const fresh = urls.filter(url => url && !known.has(url)).map<IHotelPhoto>(url => ({ url, category: 'other', caption: {} }))

    draft.photos = [...draft.photos, ...fresh].slice(0, MAX_PHOTOS)
  }

  async function upload(files: FileList | File[] | null) {
    const list = [...(files ?? [])].filter(file => IMAGE_TYPES.includes(file.type))

    if (!list.length) return

    busy.value = 'upload'

    try {
      for (const file of list) {
        if (draft.photos.length >= MAX_PHOTOS) break

        addPhotos([await repository.upload(id.value, file)])
      }
    }
    catch (caught) {
      failed(caught, t('cms.hotels.editor.uploadFailed'))
    }
    finally {
      busy.value = ''
    }
  }

  async function pickFromLibrary() {
    const picked = await modal.open<IGalleryResult>(Modal.Gallery, { library: mediaLibrary, accept: IMAGE_TYPES, current: null })

    if (picked?.url) addPhotos([picked.url])
  }

  const removePhoto = (index: number) => { draft.photos = draft.photos.filter((_, at) => at !== index) }

  function movePhoto(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= draft.photos.length || to >= draft.photos.length) return

    const next = [...draft.photos]
    const [moved] = next.splice(from, 1)

    next.splice(to, 0, moved!)
    draft.photos = next
  }

  const setCategory = (index: number, category: string) => {
    draft.photos = draft.photos.map((photo, at) => (at === index ? { ...photo, category: category as PhotoCategory } : photo))
  }

  const setCaption = (index: number, value: string | number) => {
    draft.photos = draft.photos.map((photo, at) => (at === index ? { ...photo, caption: { ...photo.caption, ru: String(value) } } : photo))
  }

  async function unlink(rowId: string, name: string) {
    const confirmed = await ask({
      title: t('cms.hotels.editor.unlinkTitle'),
      description: t('cms.hotels.editor.unlinkLead'),
      subject: name,
      confirmLabel: t('cms.hotels.editor.unlink'),
    })

    if (!confirmed) return

    try {
      adopt(await repository.unlink(id.value, rowId), false)
      historyVersion.value++
    }
    catch (caught) {
      failed(caught, t('cms.hotels.editor.actionFailed'))
    }
  }

  const localeFilled = (key: HotelLocale) => Boolean(draft.texts?.[key]?.short.trim())

  const backTo = computed(() => localePath('/app/hotels'))

  return {
    id, card, draft, ready, loadError, section, locale, saveState, savedAt, dirty, save, conflict, takeTheirs, keepMine, historyVersion, busy, amenities, countries,
    checks, missing, problems, goTo, setNumber, pointText, pointError, applyPoint,
    altName, addAltName, removeAltName, toggleList, toggleAmenity, setAmenityValue, toggleTop,
    upload, pickFromLibrary, removePhoto, movePhoto, setCategory, setCaption, unlink,
    publish, unpublish, archive, restore, localeFilled, backTo, locales: HOTEL_LOCALES,
  }
}
