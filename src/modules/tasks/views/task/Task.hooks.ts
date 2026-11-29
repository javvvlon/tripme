import { useTasksRepository } from '~/modules/tasks/repositories'
import { useManagers } from '~/modules/leads/hooks/use-managers'
import type { ITask, ITaskDetail, ITaskPatch } from '~/modules/tasks/contracts/tasks'

/**
 * @author Javlon Khalimjonov <khalimjanov2000@gmail.com>
 */
export const useTask = () => {
  const route = useRoute()
  const { failed } = useToast()
  const { one, list, create, update, comment, archive, restore } = useTasksRepository()
  const { elevated, me, people, assignOptions } = useManagers()

  const id = computed(() => String(route.params.id ?? ''))

  const { data: task, status, refresh } = useAsyncData(
    () => `cms:task:${id.value}`,
    () => one(id.value),
    { default: () => null as ITaskDetail | null },
  )

  const saving = ref(false)
  const sending = ref(false)
  const creating = ref(false)

  const canTakeParent = computed(() => Boolean(task.value && !task.value.parent && !task.value.subtasks.total && !task.value.archived_at))

  const { data: candidates, status: candidatesStatus } = useAsyncData(
    () => `cms:task-parents:${id.value}`,
    () => (canTakeParent.value ? list({ top: true }) : Promise.resolve([] as ITask[])),
    { default: () => [] as ITask[], watch: [canTakeParent], server: false, lazy: true },
  )

  const parentOptions = computed(() => candidates.value
    .filter(candidate => candidate.uuid !== task.value?.uuid && !candidate.parent)
    .map(candidate => ({ value: candidate.uuid, label: `${candidate.key} ${candidate.title}` })))

  async function save(patch: ITaskPatch) {
    if (!task.value || saving.value) return

    saving.value = true

    try {
      await update(task.value.uuid, patch)
      await refresh()
    }
    catch (e) {
      failed(e)
    }
    finally {
      saving.value = false
    }
  }

  async function send(body: string): Promise<boolean> {
    if (!task.value || !body.trim() || sending.value) return false

    sending.value = true

    try {
      await comment(task.value.uuid, body.trim())
      await refresh()

      return true
    }
    catch (e) {
      failed(e)

      return false
    }
    finally {
      sending.value = false
    }
  }

  async function addChild(title: string): Promise<boolean> {
    if (!task.value || !title.trim() || creating.value) return false

    creating.value = true

    try {
      await create({
        title,
        description: '',
        status: 'todo',
        priority: 'medium',
        assigneeId: elevated.value ? task.value.assignee?.uuid ?? me.value ?? null : me.value || null,
        dueOn: '',
        labels: '',
        parentId: task.value.uuid,
      })
      await refresh()

      return true
    }
    catch (e) {
      failed(e)

      return false
    }
    finally {
      creating.value = false
    }
  }

  async function toggleArchive() {
    if (!task.value) return

    try {
      await (task.value.archived_at ? restore(task.value.uuid) : archive(task.value.uuid))
      await refresh()
    }
    catch (e) {
      failed(e)
    }
  }

  const nameOf = (uuid: string | null): string => {
    if (!uuid) return ''

    return (people.value ?? []).find(person => person.uuid === uuid)?.name ?? '—'
  }

  return { task, status, saving, sending, creating, save, send, addChild, toggleArchive, elevated, me, assignOptions, nameOf, parentOptions, candidatesStatus }
}
