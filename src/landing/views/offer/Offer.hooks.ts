import { useToursRepository } from '~/search_engine/repositories/tours.repository'
import type { IOfferDetails, IOfferExtra, IOfferFlight } from '~/search_engine/repositories/tours.repository'
import type { Tour } from '~/search_engine/models/Tour'
import { readCriteria } from '~/shared/composables/useSearchCriteria'
import { useTourRequest } from '~/modules/leads/hooks/use-tour-request'
import { tripFromTour } from '~/modules/leads/helpers/trip'
import type { ILeadTrip } from '~/modules/leads/contracts/leads'
import { mealText } from '~/shared/helpers/meal'
import { addDays } from '~/shared/helpers/dates'
import { formatDateRange, formatDayRange } from '~/shared/utils/format'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { useHotelsRepository } from '~/modules/hotels/repositories'
import type { IHotelPublicView } from '~/modules/hotels/models/Hotel'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IOfferOption {
  key: string
  id: string
  label: string
  delta: string
  active: boolean
}

const readText = (value: unknown): string => (typeof value === 'string' ? value : '')

const EXTRAS_SHOWN = 5

const PLACEHOLDER_PALETTES = [
  ['#cfe3ea', '#e9dcc4', '#9fc3cf'],
  ['#efe3cf', '#d8c3a5', '#f6efe4'],
  ['#d6e2cf', '#eee7d6', '#b9cdb0'],
  ['#e8d6cf', '#d5cbe0', '#f2e6dd'],
  ['#d3dfe8', '#efe6d8', '#bfd2c4'],
] as const

export function placeholderTones(seed: string): Record<string, string> {
  let hash = 0

  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0

  const [a, b, c] = PLACEHOLDER_PALETTES[hash % PLACEHOLDER_PALETTES.length]!

  return { '--tone-a': a, '--tone-b': b, '--tone-c': c, '--tone-x': `${20 + (hash % 50)}%`, '--tone-y': `${25 + ((hash >> 3) % 45)}%` }
}

export const useOfferPage = () => {
  const route = useRoute()
  const router = useRouter()
  const { t, te, locale } = useI18n()
  const localePath = useLocalePath()
  const tourPrice = useTourPrice()
  const { saved } = useToast()
  const { checkOffer, fetchOfferDetails } = useToursRepository()

  const offerId = String(route.params.offerId ?? '')
  const criteria = readCriteria(route.query)
  const hotel = readText(route.query.hotel)
  const place = readText(route.query.place)
  const campaign = readText(route.query.campaign)
  const { isStaff } = useAuthSession()
  const seen = Number(route.query.seen) > 0 ? Math.round(Number(route.query.seen)) : null

  const { data, status, refresh } = useAsyncData(`offer:${offerId}:${seen ?? ''}`, () => checkOffer({
    id: offerId,
    mode: criteria.mode,
    from: criteria.from,
    to: criteria.to,
    adults: criteria.adults,
    kidAges: criteria.kidAges,
    hotel,
    seen,
  }), { server: false, lazy: true })

  const selectedId = ref(offerId)
  const variants = computed<Tour[]>(() => data.value?.variants ?? [])
  const current = computed<Tour | null>(() =>
    variants.value.find(item => item.get('id') === selectedId.value) ?? data.value?.offer ?? null)
  const state = computed(() => data.value?.state ?? null)
  const loading = computed(() => status.value === 'pending' || (status.value === 'idle' && !data.value))

  const known = (key: string, fallback: string): string => (te(key) ? t(key) : fallback)
  const cityName = computed(() => known(`city.${criteria.from}`, criteria.from))
  const countryName = computed(() => place || known(`country.${criteria.to}`, criteria.to))

  const sums = (tour: Tour): number => tour.get('uzs')?.amount ?? tourPrice.uzsOf(tour) ?? 0
  const roomOf = (tour: Tour): string => (tour.get('roomName') ?? '').trim()
  const mealOf = (tour: Tour): string => tour.get('mealPlan') ?? tour.get('mealName') ?? tour.get('mealCode') ?? ''
  const mealLabel = (tour: Tour): string => mealText(t, tour.get('mealPlan'), tour.get('mealName')) || tour.get('mealName') || ''

  const deltaOf = (pick: Tour, base: Tour): string => {
    const diff = Math.round((sums(pick) - sums(base)) / 1000) * 1000

    if (!diff) return pick.get('id') === base.get('id') ? t('offerPage.current') : ''

    return diff > 0 ? t('offerPage.more', { price: tourPrice.sum(diff) }) : t('offerPage.less', { price: tourPrice.sum(-diff) })
  }

  const optionsBy = (key: (tour: Tour) => string, keep: (tour: Tour) => string, label: (tour: Tour) => string): IOfferOption[] => {
    const base = current.value

    if (!base) return []

    const groups = new Map<string, Tour[]>()

    for (const tour of variants.value) {
      const name = key(tour)

      groups.set(name, [...(groups.get(name) ?? []), tour])
    }

    return [...groups].map(([name, list]) => {
      const pick = list.find(tour => tour.get('id') === base.get('id'))
        ?? list.find(tour => keep(tour) === keep(base))
        ?? list[0]!

      return { key: name, id: pick.get('id'), label: label(pick) || name, delta: deltaOf(pick, base), active: key(base) === name }
    })
  }

  const rooms = computed(() => optionsBy(roomOf, mealOf, roomOf))
  const meals = computed(() => optionsBy(mealOf, roomOf, mealLabel))
  const choose = (id: string) => { selectedId.value = id }

  const isPackage = computed(() => !current.value?.get('product'))
  const tones = computed(() => placeholderTones(current.value?.groupKey() ?? offerId))
  const guests = computed(() => {
    const tour = current.value
    const parts = tour ? [t('search.adults', tour.get('adults'))] : []

    if (tour?.get('children')) parts.push(t('search.kids', tour.get('children')))

    return parts.join(', ')
  })
  const nights = computed(() => (current.value ? t('search.nights', current.value.get('nights')) : ''))
  const dates = computed(() => (current.value ? formatDateRange(current.value.get('checkIn'), current.value.get('nights'), locale.value) : ''))
  const departure = computed(() => (current.value ? formatDayRange(current.value.get('checkIn'), '', locale.value) : ''))
  const returning = computed(() => (current.value ? formatDayRange(addDays(current.value.get('checkIn'), current.value.get('nights')), '', locale.value) : ''))

  const price = computed(() => (current.value ? tourPrice.main(current.value) : ''))
  const oldPrice = computed(() =>
    state.value === 'changed' && data.value?.previous && selectedId.value === offerId ? tourPrice.sum(data.value.previous) : '')
  const replaced = computed(() => Boolean(data.value?.replaced) && selectedId.value === offerId)
  const replacedNote = computed(() => {
    if (!replaced.value) return ''

    return oldPrice.value ? t('offerPage.replaced') : t('offerPage.replacedSame')
  })
  const perPerson = computed(() => {
    const tour = current.value
    const people = tour ? tour.get('adults') + tour.get('children') : 0

    return tour && people > 1 ? t('results.perPerson', { price: tourPrice.sum(Math.round(sums(tour) / people / 1000) * 1000) }) : ''
  })
  const checkedTime = computed(() => {
    const at = data.value?.checkedAt

    return at ? new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' }).format(new Date(at)) : ''
  })

  const searchQuery = computed(() => {
    const query: Record<string, string> = { from: criteria.from, to: criteria.to, adults: String(criteria.adults) }
    const tour = current.value ?? data.value?.offer

    if (criteria.mode && criteria.mode !== 'tours') query.mode = criteria.mode
    if (criteria.kidAges.length) query.kids = criteria.kidAges.join(',')
    if (tour) {
      query.date = tour.get('checkIn')
      query.nights = String(tour.get('nights'))
    }

    return query
  })
  const searchLink = computed(() => localePath({ path: '/search', query: searchQuery.value }))

  const back = () => {
    const previous = import.meta.client ? (window.history.state as { back?: unknown } | null)?.back : null

    if (typeof previous === 'string' && previous.includes('/search')) router.back()
    else void navigateTo(searchLink.value)
  }

  const share = async () => {
    const tour = current.value

    if (!tour) return

    const url = new URL(window.location.href)

    url.pathname = url.pathname.replace(/\/tour\/[^/]+$/, `/tour/${encodeURIComponent(tour.get('id'))}`)
    url.searchParams.set('seen', String(Math.round(sums(tour))))

    try {
      if (navigator.share) {
        await navigator.share({ title: tour.displayName(), url: url.toString() })

        return
      }
    }
    catch (error) {
      if ((error as { name?: string }).name === 'AbortError') return
    }

    try {
      await navigator.clipboard.writeText(url.toString())
      saved(t('offerPage.copied'))
    }
    catch {
      window.prompt(t('offerPage.share'), url.toString())
    }
  }

  const hotels = useHotelsRepository()
  const hotelCard = ref<IHotelPublicView | null>(null)

  let hotelLoaded = ''

  watch([() => current.value?.card()?.id ?? null, locale], async ([id, lang]) => {
    const key = id ? `${id}:${lang}` : ''

    if (key === hotelLoaded) return

    hotelLoaded = key

    if (!id) {
      hotelCard.value = null

      return
    }

    try {
      const view = await hotels.published(id, lang)

      if (hotelLoaded === key) hotelCard.value = view
    }
    catch {
      if (hotelLoaded === key) hotelCard.value = null
    }
  }, { immediate: true })

  const galleryPhotos = computed(() => hotelCard.value?.photos ?? [])

  const details = ref<IOfferDetails | null>(null)
  const detailsLoading = ref(false)

  watch(() => data.value?.offer?.get('id'), async (id) => {
    if (!id || details.value || detailsLoading.value) return

    detailsLoading.value = true

    try {
      details.value = await fetchOfferDetails({
        id: offerId,
        mode: criteria.mode,
        from: criteria.from,
        to: criteria.to,
        adults: criteria.adults,
        kidAges: criteria.kidAges,
        hotel,
      })
    }
    catch {
      details.value = null
    }
    finally {
      detailsLoading.value = false
    }
  }, { immediate: true })

  const legs = computed(() => {
    const tour = current.value

    if (!tour) return []

    const flights: IOfferFlight[] = details.value?.flights ?? []
    const checkIn = tour.get('checkIn')

    return [
      { key: 'there', label: `${t('offerPage.there')} · ${departure.value}`, route: `${cityName.value} → ${countryName.value}`, flights: flights.filter(flight => flight.date === checkIn), time: details.value?.departureTime ?? null },
      { key: 'back', label: `${t('offerPage.return')} · ${returning.value}`, route: `${countryName.value} → ${cityName.value}`, flights: flights.filter(flight => flight.date !== checkIn), time: null },
    ]
  })
  const hasFlights = computed(() => (details.value?.flights.length ?? 0) > 0)

  const includedItems = computed<string[] | null>(() => {
    const list = details.value?.included ?? []

    if (!list.length) return null

    return list.map((item) => {
      if (item.kind === 'flight') return t('offerPage.incFlightRoute', { route: item.text })
      if (item.kind === 'insurance') return t('offerPage.incInsurance')
      if (item.kind === 'transfer') {
        if (item.transfer === 'group') return t('offerPage.incTransferGroup')

        return item.transfer === 'individual' ? t('offerPage.incTransferIndividual') : t('offerPage.incTransfer')
      }

      return item.text
    })
  })
  const noInsurance = computed(() =>
    isPackage.value && Boolean(details.value?.included.length) && !details.value!.included.some(item => item.kind === 'insurance'))

  const extras = computed<IOfferExtra[]>(() => details.value?.extras ?? [])
  const picked = ref<string[]>([])
  const allExtras = ref(false)
  const shownExtras = computed(() => (allExtras.value ? extras.value : extras.value.slice(0, EXTRAS_SHOWN)))
  const toggleExtra = (id: string) => {
    picked.value = picked.value.includes(id) ? picked.value.filter(item => item !== id) : [...picked.value, id]
  }
  const pickedExtras = computed(() => extras.value.filter(extra => picked.value.includes(extra.id)))
  const extrasTotal = computed(() => pickedExtras.value.reduce((sum, extra) => sum + extra.uzs, 0))
  const extrasPrice = computed(() => (extrasTotal.value ? t('offerPage.extrasTotal', { price: tourPrice.sum(extrasTotal.value) }) : ''))
  const extraDate = (extra: IOfferExtra): string => (extra.date ? formatDayRange(extra.date, '', locale.value) : '')
  const extraPrice = (extra: IOfferExtra): string => t('offerPage.more', { price: tourPrice.sum(extra.uzs) })

  const trip = computed<ILeadTrip | null>(() => {
    if (!current.value) return null

    const base = tripFromTour(current.value, { from: criteria.from, to: criteria.to, toLabel: countryName.value, kidAges: criteria.kidAges })
    const withExtras = pickedExtras.value.length
      ? { ...base, extras: pickedExtras.value.map(extra => ({ title: extra.title, date: extra.date, price_uzs: extra.uzs })) }
      : base

    return campaign ? { ...withExtras, campaign } : withExtras
  })
  const summary = computed(() => [current.value?.displayName(), dates.value, price.value, extrasPrice.value].filter(Boolean).join(' · '))
  const { asking, sending, sent, request, done } = useTourRequest(() => trip.value as ILeadTrip)

  useSeoMeta({
    title: () => {
      if (state.value === 'gone') return t('offerPage.goneTitle')
      if (current.value) return t('offerPage.metaTitle', { hotel: current.value.displayName() })

      return state.value === 'unknown' ? t('offerPage.unknownTitle') : t('offerPage.loading')
    },
    robots: 'noindex, nofollow',
  })

  return {
    data, loading, refresh, state, current, rooms, meals, choose, isPackage,
    tones, cityName, countryName, guests, nights, dates, departure, returning,
    price, oldPrice, replaced, replacedNote, perPerson, checkedTime, searchLink, back, share,
    trip, summary, asking, sending, sent, request, done, mealLabel, isStaff,
    detailsLoading, legs, hasFlights, includedItems, noInsurance,
    extras, picked, toggleExtra, extrasPrice, extraDate, extraPrice, shownExtras, allExtras,
    hotelCard, galleryPhotos,
  }
}
