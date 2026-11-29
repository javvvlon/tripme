import type { ISignedUrl } from '~/shared/contracts/files'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useDocumentOpener = (sign: (id: string) => Promise<ISignedUrl>) => {
  const { t } = useI18n()
  const { failed } = useToast()

  const opening = ref<string | null>(null)

  async function open(id: string): Promise<void> {
    if (opening.value) return

    const tab = window.open('', '_blank')

    opening.value = id

    try {
      const { url } = await sign(id)

      if (tab && !tab.closed) {
        tab.opener = null
        tab.location.replace(url)
      }
      else {
        window.location.assign(url)
      }
    }
    catch (e) {
      tab?.close()
      failed(e, t('common.openFailed'))
    }
    finally {
      opening.value = null
    }
  }

  return { open, opening }
}
