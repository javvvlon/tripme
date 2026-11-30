import { Intention } from '~/shared/helpers/intentions'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export interface IMediaFolderDraft {
  name?: string
  parentId?: string | null
}

export class MediaFolderIntention extends Intention<IMediaFolderDraft> {
  protected map = { parentId: 'parent_id' }
}
