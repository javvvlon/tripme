import { PageContent } from '~/modules/content/models/PageContent'
import { PageMeta } from '~/modules/content/models/PageMeta'
import { EditableSection } from '~/modules/content/models/EditableSection'
import { SectionsIntention } from '~/modules/content/intentions/sections'
import { MediaFolderIntention } from '~/modules/content/intentions/media-folders'
import type { ContentLocale } from '~/modules/content/contracts/content'
import type {
  IContentLayoutRaw,
  IContentListRaw,
  IEditableSectionRaw,
  ContentPage,
  IPageContentRaw,
  IPageMetaDraft,
  PageSeoRaw,
  ISectionDraft,
  IListSummaryRaw,
  IMediaFolderRaw,
  IMediaUseRaw,
  IStoredFileRaw,
} from '~/modules/content/contracts/blocks'
import type { AnyObject } from '~/shared/contracts/data'
import type { IPostRaw } from '~/modules/posts/contracts/posts'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useContentRepository = () => {
  const http = useHttp()
  const folderIntention = new MediaFolderIntention()

  const pageContent = async (page: ContentPage, locale: ContentLocale): Promise<PageContent> => {
    const response = await http.call<IPageContentRaw>('Content', 'pageContent', { page })

    return PageContent.forLocale(response.data, locale)
  }

  const pageMeta = async (page: ContentPage): Promise<PageMeta> => {
    const response = await http.call<{ seo: PageSeoRaw }>('Content', 'pageMeta', { page })

    return PageMeta.fromRaw(response.data)
  }

  const savePageMeta = async (page: ContentPage, meta: IPageMetaDraft): Promise<void> => {
    await http.call<void>('Content', 'savePageMeta', { page }, new SectionsIntention().metaRequest(meta) as AnyObject)
  }

  const layouts = async (): Promise<IContentLayoutRaw[]> => {
    const response = await http.call<{ items: IContentLayoutRaw[] }>('Content', 'layouts')

    return response.data.items
  }

  const createLayout = async (grid: string, name: string): Promise<IContentLayoutRaw> => {
    const response = await http.call<IContentLayoutRaw>('Content', 'createLayout', {}, { grid, name } as AnyObject)

    return response.data
  }

  const deleteLayout = async (id: string): Promise<void> => {
    await http.call<void>('Content', 'deleteLayout', { id })
  }

  const lists = async (): Promise<IListSummaryRaw[]> => {
    const response = await http.call<{ items: IListSummaryRaw[] }>('Content', 'lists')

    return response.data.items
  }

  const list = async (id: string): Promise<IContentListRaw> => {
    const response = await http.call<IContentListRaw>('Content', 'list', { id })

    return response.data
  }

  const createList = async (payload: AnyObject): Promise<{ uuid: string }> => {
    const response = await http.call<{ uuid: string }>('Content', 'createList', {}, payload)

    return response.data
  }

  const updateList = async (id: string, payload: AnyObject): Promise<void> => {
    await http.call<void>('Content', 'updateList', { id }, payload)
  }

  const deleteList = async (id: string): Promise<void> => {
    await http.call<void>('Content', 'deleteList', { id })
  }

  const sections = async (page: ContentPage): Promise<EditableSection[]> => {
    const response = await http.call<{ items: IEditableSectionRaw[] }>('Content', 'sections', { page })

    return response.data.items.map(raw => EditableSection.fromRaw(raw))
  }

  const upload = async (file: File): Promise<string> => {
    const body = new FormData()
    body.append('file', file, file.name)

    const response = await http.call<{ url: string }>('Content', 'upload', {}, body)

    return response.data.url
  }

  const library = async (query = '', folder = ''): Promise<IStoredFileRaw[]> => {
    const params: AnyObject = {}

    if (query) params.q = query
    if (folder) params.folder = folder

    const response = await http.call<IStoredFileRaw[]>('Content', 'library', params)

    return response.data
  }

  const folders = async (): Promise<IMediaFolderRaw[]> => {
    const response = await http.call<IMediaFolderRaw[]>('Content', 'folders')

    return response.data
  }

  const createFolder = async (name: string, parentId: string | null = null): Promise<IMediaFolderRaw> => {
    const response = await http.call<IMediaFolderRaw>('Content', 'createFolder', {}, folderIntention.toRequest({ name, parentId }))

    return response.data
  }

  const renameFolder = async (id: string, name: string): Promise<void> => {
    await http.call<void>('Content', 'renameFolder', { id }, { name })
  }

  const moveFolder = async (id: string, parentId: string | null): Promise<void> => {
    await http.call<void>('Content', 'moveFolder', { id }, folderIntention.toRequest({ parentId }))
  }

  const deleteFolder = async (id: string): Promise<void> => {
    await http.call<void>('Content', 'deleteFolder', { id })
  }

  const removeUpload = async (url: string): Promise<void> => {
    try {
      await http.call<void>('Content', 'removeUpload', { url })
    }
    catch {
    }
  }

  const describeUpload = async (
    url: string,
    changes: { title?: string, folder?: string | null },
  ): Promise<void> => {
    await http.call<void>('Content', 'renameUpload', {}, { url, ...changes })
  }

  const duplicateUpload = async (url: string): Promise<IStoredFileRaw> => {
    const response = await http.call<IStoredFileRaw>('Content', 'duplicateUpload', {}, { url })

    return response.data
  }

  const uploadUsage = async (url: string): Promise<IMediaUseRaw[]> => {
    const response = await http.call<{ items: IMediaUseRaw[] }>('Content', 'uploadUsage', { url })

    return response.data.items
  }

  const previewPage = (
    page: ContentPage,
    sections: Array<ISectionDraft & { key: string }>,
    context: { layouts: IContentLayoutRaw[], lists: IContentListRaw[], posts: IPostRaw[] },
    locale: ContentLocale,
  ): PageContent =>
    PageContent.forLocale(
      new SectionsIntention().toPreview(page, sections, context.layouts, context.lists, context.posts),
      locale,
    )

  const saveSections = async (page: ContentPage, sections: ISectionDraft[]): Promise<void> => {
    await http.call<void>('Content', 'saveSections', { page }, new SectionsIntention().toRequest(sections) as AnyObject)
  }

  return {
    pageContent, pageMeta, savePageMeta,
    layouts, createLayout, deleteLayout, lists, list, createList, updateList, deleteList, sections, saveSections, previewPage, upload, library, removeUpload, describeUpload,
    folders, createFolder, renameFolder, moveFolder, deleteFolder, duplicateUpload, uploadUsage,
  }
}
