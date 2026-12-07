import { useHotelsRepository } from '~/modules/hotels/repositories'
import { IMPORT_MAX_ROWS } from '~/modules/hotels/contracts/hotels'
import type { IImportChange, IImportNote, IImportPreview, IImportResult, IImportRow, IImportSummary } from '~/modules/hotels/contracts/hotels'
import { fieldLabelKey, listOf } from '../hotelHistory/HotelHistory.config'
import type { IHotelImportProps, IImportChip, IImportFile, IImportLine, IImportView, ImportStep } from './HotelImport.d'
import { IMPORT_FAILURES, LINE_ORDER, RESULT_FAILURES, TEXT_LOCALES, TEXT_PARTS, clipText, geminiTemplate, hotelsIn } from './HotelImport.config'

const UNION_FIELDS = ['altNames', 'suitsFor']

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useHotelImport = (props: IHotelImportProps, open: Ref<boolean>, emit: (event: 'done') => void) => {
  const { t } = useI18n()
  const toast = useToast()
  const localePath = useLocalePath()
  const repository = useHotelsRepository()

  const step = ref<ImportStep>('pick')
  const files = ref<IImportFile[]>([])
  const pasted = ref('')
  const dragging = ref(false)
  const busy = ref(false)
  const error = ref('')
  const preview = ref<IImportPreview | null>(null)
  const picked = ref<number[]>([])
  const similar = ref<number[]>([])
  const expanded = ref<number[]>([])
  const overwrite = ref(false)
  const summary = ref<IImportSummary | null>(null)

  let fileId = 0

  function reset() {
    step.value = 'pick'
    files.value = []
    pasted.value = ''
    dragging.value = false
    error.value = ''
    preview.value = null
    picked.value = []
    similar.value = []
    expanded.value = []
    overwrite.value = false
    summary.value = null
  }

  watch(open, (value) => {
    if (value) reset()
  })

  const pastedItems = computed<unknown[] | null>(() => {
    if (!pasted.value.trim()) return []

    try {
      return hotelsIn(pasted.value)
    }
    catch {
      return null
    }
  })

  const pasteError = computed(() => (pastedItems.value === null ? t('cms.hotels.import.pasteInvalid') : ''))

  const items = computed(() => [...files.value.flatMap(file => file.items), ...(pastedItems.value ?? [])])

  const tooMany = computed(() => items.value.length > IMPORT_MAX_ROWS)

  const canPreview = computed(() => items.value.length > 0 && !tooMany.value && !pasteError.value)

  async function addFiles(list: FileList | null | undefined) {
    for (const file of Array.from(list ?? [])) {
      let parsed: unknown[] | null

      try {
        parsed = hotelsIn(await file.text())
      }
      catch {
        parsed = null
      }

      fileId += 1
      files.value = [...files.value, { id: fileId, name: file.name, count: parsed?.length ?? 0, failed: parsed === null, items: parsed ?? [] }]
    }
  }

  function pickFiles(event: Event) {
    const input = event.target as HTMLInputElement

    void addFiles(input.files)
    input.value = ''
  }

  function drop(event: DragEvent) {
    dragging.value = false
    void addFiles(event.dataTransfer?.files)
  }

  const removeFile = (id: number) => {
    files.value = files.value.filter(file => file.id !== id)
  }

  async function copyTemplate() {
    try {
      await navigator.clipboard.writeText(geminiTemplate(props.options))
      toast.success(t('cms.hotels.import.templateCopied'))
    }
    catch {
      toast.error(t('cms.hotels.import.copyFailed'))
    }
  }

  function failureText(caught: unknown, fallback: string): string {
    const failure = repository.importFailure(caught)

    if (failure && IMPORT_FAILURES.includes(failure.code)) {
      return t(`cms.hotels.import.errors.${failure.code}`, { max: failure.max ?? IMPORT_MAX_ROWS })
    }

    return toast.failed(caught, fallback)
  }

  async function runPreview() {
    if (!canPreview.value || busy.value) return

    busy.value = true
    error.value = ''

    try {
      const result = await repository.importPreview(items.value)

      preview.value = result
      picked.value = result.rows.filter(row => row.action !== 'invalid').map(row => row.index)
      similar.value = []
      expanded.value = []
      overwrite.value = false
      step.value = 'review'
    }
    catch (caught) {
      error.value = failureText(caught, t('cms.hotels.import.previewFailed'))
    }
    finally {
      busy.value = false
    }
  }

  const rows = computed(() => preview.value?.rows ?? [])

  const selectable = computed(() => rows.value.filter(row => row.action !== 'invalid'))

  const allPicked = computed(() => selectable.value.length > 0 && selectable.value.every(row => picked.value.includes(row.index)))

  const somePicked = computed(() => picked.value.length > 0 && !allPicked.value)

  const toggleAll = (value: boolean) => {
    picked.value = value ? selectable.value.map(row => row.index) : []
  }

  const toggle = (index: number, value: boolean) => {
    picked.value = value ? [...new Set([...picked.value, index])] : picked.value.filter(item => item !== index)
  }

  const toggleExpand = (index: number) => {
    expanded.value = expanded.value.includes(index) ? expanded.value.filter(item => item !== index) : [...expanded.value, index]
  }

  const setSimilar = (index: number, value: boolean) => {
    similar.value = value ? [...new Set([...similar.value, index])] : similar.value.filter(item => item !== index)
  }

  const label = (field: string) => t(fieldLabelKey(field))

  function listLabel(field: string, key: string): string {
    if (field === 'suitsFor') return t(`hotel.suits.${key}`)
    if (field === 'topAmenities') return t(`hotel.amenity.${key}`)

    return key
  }

  function valueOf(field: string, value: unknown): string {
    if (value === null || value === undefined || value === '') return ''

    switch (field) {
      case 'stars':
        return `${value}★`
      case 'kind':
        return t(`cms.hotels.kinds.${value}`)
      case 'country':
        return props.options.countries.find(item => item.slug === value)?.label ?? String(value)
      case 'beachLine':
        return value === 'none' ? t('hotel.beach.none') : t('hotel.beach.line', { n: String(value) })
      case 'beachType':
        return t(`hotel.beach.types.${value}`)
      case 'altNames':
      case 'suitsFor':
      case 'topAmenities':
        return listOf(value).map(key => listLabel(field, key)).join(', ')
      default:
        return clipText(String(value))
    }
  }

  function lineOf(key: string, title: string, from: string, to: string, change: { overwrite: boolean }, full = to): IImportLine {
    return { key, label: title, from: change.overwrite ? from : '', to, title: full, overwrite: change.overwrite, skipped: change.overwrite && !overwrite.value }
  }

  function linesOf(changes: IImportChange[]): IImportLine[] {
    const byField = new Map(changes.map(change => [change.field, change]))
    const lines: IImportLine[] = []

    for (const field of LINE_ORDER) {
      if (field === 'point') {
        const lat = byField.get('lat')
        const lng = byField.get('lng')

        if (!lat && !lng) continue

        const pair = (part: 'from' | 'to') => [lat?.[part], lng?.[part]].filter(value => value !== null && value !== undefined && value !== '').join(', ')

        lines.push(lineOf('point', label('point'), pair('from'), pair('to'), { overwrite: Boolean(lat?.overwrite || lng?.overwrite) }))
        continue
      }

      const change = byField.get(field)

      if (!change) continue

      if (UNION_FIELDS.includes(field)) {
        const before = listOf(change.from)
        const added = listOf(change.to).filter(item => !before.includes(item))

        const list = added.map(item => listLabel(field, item)).join(', ')

        lines.push(lineOf(field, label(field), '', before.length ? `+ ${list}` : list, change))
        continue
      }

      lines.push(lineOf(field, label(field), valueOf(field, change.from), valueOf(field, change.to), change))
    }

    for (const locale of TEXT_LOCALES) {
      for (const part of TEXT_PARTS) {
        const change = byField.get(`texts.${locale}.${part}`)

        if (!change) continue

        const to = String(change.to ?? '')

        lines.push(lineOf(change.field, `${locale.toUpperCase()} · ${t(`cms.hotels.fields.${part}`)}`, clipText(String(change.from ?? '')), clipText(to), change, to))
      }
    }

    return lines
  }

  function chipsOf(changes: IImportChange[]): IImportChip[] {
    return changes
      .filter(change => change.field.startsWith('amenities.'))
      .map((change) => {
        const key = change.field.slice('amenities.'.length)
        const name = t(`hotel.amenity.${key}`)
        const value = (raw: unknown) => (raw === true || raw === null || raw === undefined ? '' : String(raw))
        const text = change.overwrite
          ? `${name} ${value(change.from) || '✓'} → ${value(change.to) || '✓'}`
          : [name, value(change.to)].filter(Boolean).join(' · ')

        return { key, label: text, overwrite: change.overwrite, skipped: change.overwrite && !overwrite.value }
      })
  }

  function viewOf(row: IImportRow): IImportView {
    const asSimilar = Boolean(row.similar) && similar.value.includes(row.index)
    const changes = asSimilar && row.similar ? row.similar.changes : row.changes

    return {
      row,
      changes,
      fills: changes.filter(change => !change.overwrite).length,
      overwrites: changes.filter(change => change.overwrite).length,
      similar: asSimilar,
      target: asSimilar ? row.similar : row.target,
      lines: linesOf(changes),
      chips: chipsOf(changes),
    }
  }

  const views = computed(() => rows.value.map(viewOf))

  const counts = computed(() => ({
    create: views.value.filter(view => view.row.action === 'create' && !view.similar).length,
    update: views.value.filter(view => view.row.action === 'update' || view.similar).length,
    invalid: views.value.filter(view => view.row.action === 'invalid').length,
    overwrites: views.value.filter(view => view.row.action !== 'invalid' && view.overwrites > 0).length,
  }))

  function noteText(note: IImportNote): string {
    const list = (note.values ?? []).join(', ')
    const field = note.field ? noteField(note.field) : ''

    return t(`cms.hotels.import.notes.${note.code}`, { field, list, row: note.row ?? 0 })
  }

  function noteField(field: string): string {
    const text = /^texts\.([a-z]{2})\.(short|about)$/.exec(field)

    if (text) return `${text[1]!.toUpperCase()} · ${t(`cms.hotels.fields.${text[2]}`)}`

    return label(field)
  }

  const applied = (view: IImportView) => (overwrite.value ? view.fills + view.overwrites : view.fills)

  async function commit() {
    if (!preview.value || !picked.value.length || busy.value) return

    busy.value = true
    error.value = ''

    try {
      const result = await repository.importCommit({
        token: preview.value.token,
        overwrite: overwrite.value,
        rows: rows.value
          .filter(row => picked.value.includes(row.index))
          .map(row => ({ index: row.index, similar: Boolean(row.similar) && similar.value.includes(row.index) })),
      })

      summary.value = result
      step.value = 'done'
      emit('done')
    }
    catch (caught) {
      const failure = repository.importFailure(caught)

      if (failure?.code === 'expired') {
        step.value = 'pick'
        preview.value = null
        error.value = t('cms.hotels.import.errors.expired')
      }
      else {
        error.value = toast.failed(caught, t('cms.hotels.import.commitFailed'))
      }
    }
    finally {
      busy.value = false
    }
  }

  function resultText(result: IImportResult): string {
    if (result.status !== 'failed') return t(`cms.hotels.import.results.${result.status}`)

    const code = RESULT_FAILURES.includes(result.code) ? result.code : 'error'

    return t(`cms.hotels.import.failures.${code}`, { fields: result.fields.map(label).join(', ') })
  }

  const hotelLink = (id: string) => localePath(`/app/hotels/${id}`)

  function confirm() {
    if (step.value === 'pick') return runPreview()
    if (step.value === 'review') return commit()

    reset()
  }

  function back() {
    step.value = 'pick'
    preview.value = null
    error.value = ''
  }

  const confirmLabel = computed(() => {
    if (step.value === 'pick') return t('cms.hotels.import.check')
    if (step.value === 'review') return t('cms.hotels.import.confirm', { n: picked.value.length })

    return t('cms.hotels.import.again')
  })

  const cancelLabel = computed(() => (step.value === 'done' ? t('cms.hotels.import.close') : undefined))

  const busyLabel = computed(() => (step.value === 'pick' ? t('cms.hotels.import.checking') : t('cms.hotels.import.importing')))

  const disabled = computed(() => {
    if (step.value === 'pick') return !canPreview.value
    if (step.value === 'review') return !picked.value.length

    return false
  })

  return {
    step, files, pasted, dragging, busy, error, overwrite, summary, expanded, picked,
    pasteError, items, tooMany, pickFiles, drop, removeFile, copyTemplate,
    views, counts, selectable, allPicked, somePicked, toggleAll, toggle, toggleExpand, setSimilar,
    noteText, applied, resultText, hotelLink, confirm, back, confirmLabel, cancelLabel, busyLabel, disabled,
  }
}
