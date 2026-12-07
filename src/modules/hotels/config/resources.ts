import type { IResource } from '../../../shared/contracts/data'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const resource: IResource = {
  name: 'Hotels',
  prefix: '',
  resources: {
    hotel: { url: 'hotels/:id', method: 'GET' },

    list: { url: 'cms/hotels', method: 'GET', params: ['q', 'country', 'page', 'per_page'] },
    stats: { url: 'cms/hotels/stats', method: 'GET' },
    options: { url: 'cms/hotels/options', method: 'GET' },
    create: { url: 'cms/hotels', method: 'POST' },
    one: { url: 'cms/hotels/:id', method: 'GET' },
    update: { url: 'cms/hotels/:id', method: 'PATCH' },
    publish: { url: 'cms/hotels/:id/publish', method: 'POST' },
    unpublish: { url: 'cms/hotels/:id/unpublish', method: 'POST' },
    archive: { url: 'cms/hotels/:id/archive', method: 'POST' },
    restore: { url: 'cms/hotels/:id/restore', method: 'POST' },
    remove: { url: 'cms/hotels/:id', method: 'DELETE' },
    history: { url: 'cms/hotels/:id/history', method: 'GET' },
    upload: { url: 'cms/hotels/:id/upload', method: 'POST' },
    unlink: { url: 'cms/hotels/:id/suppliers/:row/unlink', method: 'POST' },
    importPreview: { url: 'cms/hotels/import/preview', method: 'POST' },
    importCommit: { url: 'cms/hotels/import', method: 'POST' },

    queue: { url: 'cms/hotels/matching', method: 'GET', params: ['state', 'q', 'country', 'page', 'per_page'] },
    match: { url: 'cms/hotels/matching/:id', method: 'GET' },
    link: { url: 'cms/hotels/matching/:id/link', method: 'POST' },
    createFromSupplier: { url: 'cms/hotels/matching/:id/create', method: 'POST' },
    confirm: { url: 'cms/hotels/matching/:id/confirm', method: 'POST' },
    reject: { url: 'cms/hotels/matching/:id/reject', method: 'POST' },
    notHotel: { url: 'cms/hotels/matching/:id/not-hotel', method: 'POST' },
    restoreRow: { url: 'cms/hotels/matching/:id/restore', method: 'POST' },
    skip: { url: 'cms/hotels/matching/:id/skip', method: 'POST' },
  },
}
