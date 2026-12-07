import { useHotelsRepository } from '~/modules/hotels/repositories'
import type { IHotelLookup, IHotelRow, IMatchDetail, IMatchPage, MatchState } from '~/modules/hotels/contracts/hotels'
import { LOOKUP_MIN_CHARS, SEARCH_DEBOUNCE_MS } from './Matching.config'

type MatchAction = 'link' | 'create' | 'confirm' | 'reject' | 'notHotel' | 'restoreRow' | 'skip'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
function debouncedRef(source: Ref<string>) {
  const value = ref(source.value.trim())
  let timer: ReturnType<typeof setTimeout> | null = null

  watch(source, (next) => {
    if (timer) clearTimeout(timer)

    timer = setTimeout(() => { value.value = next.trim() }, SEARCH_DEBOUNCE_MS)
  })

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer)
  })

  return value
}

export const useMatching = () => {
  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const localePath = useLocalePath()
  const { failed, saved } = useToast()
  const { ask } = useConfirm()
  const repository = useHotelsRepository()
  const { page, perPage, pageQuery, setPage, setPerPage, toFirst } = usePageQuery()

  const state = ref<MatchState>('pending')
  const query = ref('')
  const country = ref('')
  const debounced = debouncedRef(query)

  watch([state, debounced, country], toFirst)

  const { data, status, refresh } = useAsyncData<IMatchPage | null>(
    'cms:hotels:matching',
    () => repository.queue({ state: state.value, q: debounced.value, country: country.value }, pageQuery.value),
    { default: () => null, watch: [state, debounced, country, pageQuery] },
  )

  const rows = computed(() => data.value?.items ?? [])
  const total = computed(() => data.value?.total ?? 0)
  const pages = computed(() => data.value?.pages ?? 1)
  const countries = computed(() => data.value?.countries ?? [])

  const lookup = ref<IHotelLookup | null>(null)

  watch([debounced, country], () => { lookup.value = null })
  watch(data, (next) => {
    if (next?.lookup) lookup.value = next.lookup
  })

  const lookupNote = computed(() => {
    if (debounced.value.length < LOOKUP_MIN_CHARS) return ''
    if (!country.value) return t('cms.hotels.matching.lookup.pickCountry')
    if (status.value === 'pending' && !lookup.value) return t('cms.hotels.matching.lookup.searching')
    if (!lookup.value) return ''

    const { added, answered, operators } = lookup.value
    const found = added ? t('cms.hotels.matching.lookup.added', { n: added }) : t('cms.hotels.matching.lookup.none')

    return answered < operators ? `${found} · ${t('cms.hotels.matching.lookup.partial', { answered, total: operators })}` : found
  })

  const selectedId = ref<string | null>(typeof route.query.row === 'string' ? route.query.row : null)
  const detail = ref<IMatchDetail | null>(null)
  const detailLoading = ref(false)
  const busy = ref<MatchAction | null>(null)

  let detailToken = 0

  async function loadDetail(id: string | null) {
    const token = ++detailToken

    if (!id) {
      detail.value = null

      return
    }

    detailLoading.value = true

    try {
      const next = await repository.match(id)

      if (token === detailToken) detail.value = next
    }
    catch (caught) {
      if (token === detailToken) {
        detail.value = null
        failed(caught, t('cms.hotels.matching.loadFailed'))
      }
    }
    finally {
      if (token === detailToken) detailLoading.value = false
    }
  }

  watch(selectedId, (id) => {
    void loadDetail(id)
    void router.replace({ query: { ...route.query, row: id ?? undefined } })
  }, { immediate: true })

  watch(rows, (items) => {
    if (selectedId.value && (items.some(item => item.id === selectedId.value) || detail.value?.id === selectedId.value)) return

    selectedId.value = items[0]?.id ?? null
  })

  const select = (id: string) => {
    selectedId.value = id
  }

  function nextAfter(id: string): string | null {
    const index = rows.value.findIndex(item => item.id === id)

    if (index < 0) return rows.value[0]?.id ?? null

    return rows.value[index + 1]?.id ?? rows.value[index - 1]?.id ?? null
  }

  async function advance(id: string, leaves: boolean) {
    const next = leaves ? nextAfter(id) : id

    await refresh()

    if (leaves) {
      selectedId.value = next && rows.value.some(item => item.id === next) ? next : rows.value[0]?.id ?? null
    }
    else {
      await loadDetail(id)
    }
  }

  async function run(action: MatchAction, task: () => Promise<unknown>, leaves: boolean, message?: string) {
    const id = detail.value?.id

    if (!id || busy.value) return

    busy.value = action

    try {
      await task()

      if (message) saved(message)

      await advance(id, leaves)
    }
    catch (caught) {
      failed(caught, t('cms.hotels.matching.actionFailed'))
    }
    finally {
      busy.value = null
    }
  }

  const link = (hotelId: string) => run('link', () => repository.link(detail.value!.id, hotelId), state.value !== 'confirmed', t('cms.hotels.matching.linked'))

  const confirm = () => run('confirm', () => repository.decide('confirm', detail.value!.id), true, t('cms.hotels.matching.confirmed'))

  const reject = () => run('reject', () => repository.decide('reject', detail.value!.id), true, t('cms.hotels.matching.rejected'))

  const notHotel = () => run('notHotel', () => repository.decide('notHotel', detail.value!.id), true, t('cms.hotels.matching.markedNotHotel'))

  const restoreRow = () => run('restoreRow', () => repository.decide('restoreRow', detail.value!.id), true, t('cms.hotels.matching.restored'))

  const skip = () => run('skip', () => repository.skip(detail.value!.id), true)

  async function unlinkConfirmed() {
    if (!detail.value?.hotel) return

    const ok = await ask({
      title: t('cms.hotels.matching.unlinkTitle'),
      description: t('cms.hotels.matching.unlinkText'),
      subject: detail.value.hotel.name,
      confirmLabel: t('cms.hotels.matching.unlink'),
    })

    if (ok) await reject()
  }

  async function create() {
    const id = detail.value?.id

    if (!id || busy.value) return

    busy.value = 'create'

    try {
      const hotelId = await repository.createFromSupplier(id)

      await navigateTo(localePath(`/app/hotels/${hotelId}`))
    }
    catch (caught) {
      failed(caught, t('cms.hotels.matching.actionFailed'))
    }
    finally {
      busy.value = null
    }
  }

  const manualQuery = ref('')
  const manualDebounced = debouncedRef(manualQuery)
  const manualResults = ref<IHotelRow[]>([])
  const manualLoading = ref(false)

  let manualToken = 0

  watch([manualDebounced, () => detail.value?.id], async ([q]) => {
    const token = ++manualToken

    if (!q || q.length < 2 || !detail.value) {
      manualResults.value = []

      return
    }

    manualLoading.value = true

    try {
      const found = await repository.search(q, detail.value.country)

      if (token === manualToken) manualResults.value = found.items.filter(item => !item.archivedAt)
    }
    catch {
      if (token === manualToken) manualResults.value = []
    }
    finally {
      if (token === manualToken) manualLoading.value = false
    }
  })

  watch(() => detail.value?.id, () => { manualQuery.value = '' })

  const editorOf = (hotelId: string) => localePath(`/app/hotels/${hotelId}`)

  return {
    state, query, country, rows, total, pages, countries, status, lookupNote,
    page, perPage, setPage, setPerPage,
    selectedId, select, detail, detailLoading, busy,
    link, confirm, reject, notHotel, restoreRow, skip, unlinkConfirmed, create,
    manualQuery, manualResults, manualLoading, editorOf,
  }
}
