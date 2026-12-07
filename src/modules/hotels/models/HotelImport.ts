import type {
  IImportPreview, IImportPreviewRaw, IImportRow, IImportRowRaw, IImportSummary, IImportSummaryRaw, IImportTarget, IImportTargetRaw,
} from '../contracts/hotels'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
const targetOf = (raw: IImportTargetRaw): IImportTarget => ({
  id: raw.id,
  name: raw.name,
  stars: raw.stars,
  resort: raw.resort,
  countryLabel: raw.country_label,
  status: raw.status,
  archived: raw.archived,
})

const rowOf = (raw: IImportRowRaw): IImportRow => ({
  index: raw.index,
  name: raw.name,
  stars: raw.stars,
  kind: raw.kind,
  resort: raw.resort,
  country: raw.country,
  countryLabel: raw.country_label,
  action: raw.action,
  target: raw.target ? targetOf(raw.target) : null,
  similar: raw.similar ? { ...targetOf(raw.similar), score: raw.similar.score, changes: raw.similar.changes ?? [] } : null,
  changes: raw.changes ?? [],
  locales: raw.locales ?? [],
  warnings: raw.warnings ?? [],
  errors: raw.errors ?? [],
})

export const importPreviewOf = (raw: IImportPreviewRaw): IImportPreview => ({
  token: raw.token,
  expiresAt: raw.expires_at,
  rows: (raw.rows ?? []).map(rowOf),
})

export const importSummaryOf = (raw: IImportSummaryRaw): IImportSummary => ({
  results: (raw.results ?? []).map(result => ({
    index: result.index,
    status: result.status,
    hotelId: result.hotel_id,
    name: result.name,
    code: result.code ?? '',
    fields: result.fields ?? [],
  })),
  created: raw.created,
  updated: raw.updated,
  unchanged: raw.unchanged,
  failed: raw.failed,
})
