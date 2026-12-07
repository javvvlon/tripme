import { useHotelsRepository } from '~/modules/hotels/repositories'
import type { ICountry, IHotelPage, IHotelRow, IHotelStats } from '~/modules/hotels/contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useHotels = () => {
  const { t } = useI18n()
  const localePath = useLocalePath()
  const { failed } = useToast()
  const repository = useHotelsRepository()
  const { page, perPage, pageQuery, setPage, setPerPage, toFirst } = usePageQuery()

  const query = ref('')
  const country = ref('')
  const debounced = ref('')

  let timer: ReturnType<typeof setTimeout> | null = null

  watch(query, (next) => {
    if (timer) clearTimeout(timer)

    timer = setTimeout(() => { debounced.value = next.trim() }, 300)
  })

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer)
  })

  watch([debounced, country], toFirst)

  const { data, status } = useAsyncData<IHotelPage | null>(
    'cms:hotels',
    () => repository.page({ q: debounced.value, country: country.value }, pageQuery.value),
    { default: () => null, watch: [debounced, country, pageQuery] },
  )

  const { data: stats } = useAsyncData<IHotelStats | null>('cms:hotels:stats', () => repository.stats(), { default: () => null })

  const { data: options } = useAsyncData('cms:hotels:options', () => repository.options(), { default: () => ({ amenities: [], countries: [] as ICountry[] }) })

  const rows = computed(() => data.value?.items ?? [])
  const total = computed(() => data.value?.total ?? 0)
  const pages = computed(() => data.value?.pages ?? 1)
  const countries = computed(() => data.value?.countries ?? [])

  const creating = ref(false)
  const busy = ref(false)
  const error = ref('')
  const draft = reactive({ name: '', country: '', stars: '', resort: '' })

  const canCreate = computed(() => draft.name.trim().length > 1 && Boolean(draft.country))

  function open() {
    Object.assign(draft, { name: '', country: country.value, stars: '', resort: '' })
    error.value = ''
    creating.value = true
  }

  async function submit() {
    if (!canCreate.value || busy.value) return

    busy.value = true
    error.value = ''

    try {
      const card = await repository.create({ name: draft.name, country: draft.country, stars: draft.stars ? Number(draft.stars) : null, resort: draft.resort })

      creating.value = false
      await navigateTo(localePath(`/app/hotels/${card.id}`))
    }
    catch (caught) {
      error.value = failed(caught, t('cms.hotels.createFailed'))
    }
    finally {
      busy.value = false
    }
  }

  const go = (id: string) => navigateTo(localePath(`/app/hotels/${id}`))

  const importing = ref(false)

  const importOptions = computed(() => ({ amenities: options.value?.amenities ?? [], countries: options.value?.countries ?? [] }))

  const imported = () => refreshNuxtData(['cms:hotels', 'cms:hotels:stats'])

  const { removing, remove } = useArchiveRemoval()

  const hasArchived = computed(() => rows.value.some(row => row.archivedAt))

  const removeHotel = async (row: IHotelRow) => {
    if (await remove('hotel', row.id, row.name, () => repository.remove(row.id))) await imported()
  }

  return {
    query, country, rows, total, pages, countries, status, stats, options,
    page, perPage, setPage, setPerPage,
    creating, busy, error, draft, canCreate, open, submit, go,
    importing, importOptions, imported,
    removing, hasArchived, removeHotel,
  }
}
