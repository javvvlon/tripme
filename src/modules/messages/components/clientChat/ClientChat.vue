<template>
    <ChatThread
        :messages="messages" me="staff"
        :busy="busy" :loading="loading"
        :placeholder="t('messages.staffPlaceholder')"
        :empty-text="t('messages.staffEmpty')"
        :rejected="rejected"
        @send="send"
    />
</template>

<script setup lang="ts">
import ChatThread from '~/modules/messages/components/chatThread/ChatThread.vue'
import { useMessagesRepository } from '~/modules/messages/repositories'
import { useMessageStream } from '~/modules/messages/hooks/use-message-stream'
import type { IMessage, IRejectedMessage } from '~/modules/messages/contracts/messages'
import type { IClientChatProps } from './ClientChat.d'

const props = defineProps<IClientChatProps>()
const emit = defineEmits<{ read: [], sent: [] }>()

const { t } = useI18n()
const { failed } = useToast()
const { clientThread, sendToClient } = useMessagesRepository()

const POLL_MS = 60000

const messages = ref<IMessage[]>([])
const loading = ref(true)
const busy = ref(false)
const rejected = ref<IRejectedMessage | null>(null)

let timer: ReturnType<typeof setInterval> | null = null

const { onEvent } = useMessageStream()

onEvent((event) => {
    if (event.type !== 'message' || event.clientId !== props.clientId) return

    if (messages.value.some(message => message.id === event.message.id)) {
        messages.value = messages.value.map(message => (message.id === event.message.id ? event.message : message))
    }
    else void load()
})

async function load() {
    try {
        messages.value = (await clientThread(props.clientId)).messages
        emit('read')
    }
    catch {
        return
    }
    finally {
        loading.value = false
    }
}

async function send(body: string) {
    busy.value = true

    try {
        messages.value = [...messages.value, await sendToClient(props.clientId, body)]
        rejected.value = null
        emit('sent')
    }
    catch (e) {
        const data = (e as { status?: number, data?: { code?: string, term?: string } })

        if (data.status === 422 && data.data?.code === 'operator_named') rejected.value = { body, term: data.data.term ?? '' }
        else failed(e)
    }
    finally {
        busy.value = false
    }
}

watch(() => props.clientId, () => {
    loading.value = true
    messages.value = []
    void load()
}, { immediate: true })

onMounted(() => { timer = setInterval(() => { if (!document.hidden) void load() }, POLL_MS) })
onBeforeUnmount(() => { if (timer) clearInterval(timer) })
</script>
