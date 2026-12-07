/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export type ArchiveKind = 'lead' | 'order' | 'task' | 'note' | 'selection' | 'staff' | 'hotel'

export const useArchiveRemoval = () => {
  const { t } = useI18n()
  const { ask } = useConfirm()
  const { saved, failed } = useToast()
  const removing = ref<string | null>(null)

  const remove = async (kind: ArchiveKind, id: string, subject: string, run: () => Promise<unknown>): Promise<boolean> => {
    const sure = await ask({
      title: t('cms.archive.delete.title'),
      description: t(`cms.archive.delete.texts.${kind}`),
      subject: subject || undefined,
      confirmLabel: t('cms.archive.delete.confirm'),
    })

    if (!sure) return false

    removing.value = id

    try {
      await run()
      saved(t('cms.archive.delete.done'))

      return true
    }
    catch (error) {
      failed(error)

      return false
    }
    finally {
      removing.value = null
    }
  }

  return { removing, remove }
}
