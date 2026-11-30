import type { IMediaFolder } from '~/shared/components/mediaLibrary/MediaLibrary.d'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IFolderRow {
  folder: IMediaFolder
  depth: number
}

const byName = (a: IMediaFolder, b: IMediaFolder) => a.name.localeCompare(b.name)

export const childFolders = (folders: IMediaFolder[], parentId: string | null): IMediaFolder[] =>
  folders.filter(folder => (folder.parentId ?? null) === parentId).sort(byName)

export function folderRows(folders: IMediaFolder[], skip: Set<string> = new Set()): IFolderRow[] {
  const known = new Set(folders.map(folder => folder.id))
  const rows: IFolderRow[] = []
  const seen = new Set<string>()

  const walk = (parentId: string | null, depth: number) => {
    for (const folder of childFolders(folders, parentId)) {
      if (seen.has(folder.id) || skip.has(folder.id)) continue

      seen.add(folder.id)
      rows.push({ folder, depth })
      walk(folder.id, depth + 1)
    }
  }

  walk(null, 0)

  for (const folder of folders) {
    if (!seen.has(folder.id) && !skip.has(folder.id) && folder.parentId && !known.has(folder.parentId)) {
      seen.add(folder.id)
      rows.push({ folder, depth: 0 })
      walk(folder.id, 1)
    }
  }

  return rows
}

export function folderTrail(folders: IMediaFolder[], id: string): IMediaFolder[] {
  const byId = new Map(folders.map(folder => [folder.id, folder]))
  const trail: IMediaFolder[] = []
  const seen = new Set<string>()
  let current = byId.get(id)

  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    trail.unshift(current)
    current = current.parentId ? byId.get(current.parentId) : undefined
  }

  return trail
}

export function folderBranch(folders: IMediaFolder[], id: string): Set<string> {
  const branch = new Set([id])
  let grew = true

  while (grew) {
    grew = false

    for (const folder of folders) {
      if (folder.parentId && branch.has(folder.parentId) && !branch.has(folder.id)) {
        branch.add(folder.id)
        grew = true
      }
    }
  }

  return branch
}

export const folderTotal = (folders: IMediaFolder[], id: string): number => {
  const branch = folderBranch(folders, id)

  return folders.reduce((sum, folder) => sum + (branch.has(folder.id) ? folder.count : 0), 0)
}

export const folderOptionLabel = (row: IFolderRow): string => `${'   '.repeat(row.depth)}${row.folder.name}`
