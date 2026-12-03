<template>
    <div class="tm-inbox">
        <SectionHead :level="1" :title="t('messages.inboxTitle')" :sub="rows.length ? t('messages.inbox.lead', { unread: totalUnread, waiting: waitingCount }) : ''" />

        <PushPrompt audience="staff" />

        <div class="tm-inbox__panel" :class="{ 'is-open': selected }">
            <div v-if="!rows.length && !applied" class="tm-inbox__empty">
                <template v-if="status === 'pending'">
                    <p>{{ t('messages.loading') }}</p>
                </template>
                <template v-else>
                    <span class="tm-inbox__empty-icon" aria-hidden="true"><Icon name="mail" :size="28" /></span>
                    <strong>{{ t('messages.inboxEmpty') }}</strong>
                    <p>{{ t('messages.inboxEmptyText') }}</p>
                </template>
            </div>

            <template v-else>
                <aside class="tm-inbox__list">
                    <div class="tm-inbox__tools">
                        <label class="tm-inbox__search">
                            <Icon name="search" :size="16" />
                            <input v-model="query" type="search" :placeholder="t('messages.inbox.search')" :aria-label="t('messages.inbox.search')">
                        </label>

                        <div class="tm-inbox__tabs" role="tablist" :aria-label="t('messages.inbox.tabsLabel')">
                            <button
                                v-for="tab in tabs" :key="tab.key"
                                type="button" role="tab"
                                class="tm-inbox__tab"
                                :class="{ 'is-active': tab.key === activeTab, 'is-alert': tab.key === 'waiting' && tab.count > 0 }"
                                :aria-selected="tab.key === activeTab"
                                @click="activeTab = tab.key"
                            >
                                {{ t(`messages.inbox.tabs.${tab.key}`) }}
                                <span class="tm-inbox__tab-count">{{ tab.count }}</span>
                            </button>
                        </div>

                        <label v-if="managers.length > 1" class="tm-inbox__manager">
                            <span>{{ t('messages.inbox.manager') }}</span>
                            <select v-model="managerId">
                                <option value="">{{ t('messages.inbox.anyManager') }}</option>
                                <option v-for="manager in managers" :key="manager.id" :value="manager.id">{{ manager.name }}</option>
                                <option value="none">{{ t('messages.inbox.noManager') }}</option>
                            </select>
                        </label>
                    </div>

                    <div class="tm-inbox__rows">
                        <p v-if="!visible.length" class="tm-inbox__nothing">{{ t('messages.inbox.nothing') }}</p>

                        <button
                            v-for="row in visible" :key="row.client_id"
                            type="button" class="tm-inbox__row"
                            :class="{ 'is-active': row.client_id === selected, 'is-unread': row.unread }"
                            @click="open(row.client_id)"
                        >
                            <span class="tm-inbox__avatar" aria-hidden="true">{{ initials(row.name) }}</span>
                            <span class="tm-inbox__row-main">
                                <span class="tm-inbox__row-top">
                                    <strong>{{ row.name }}</strong>
                                    <time v-if="row.last_message_at">{{ when(row.last_message_at) }}</time>
                                </span>
                                <span v-if="row.phone || row.ref" class="tm-inbox__meta">
                                    <span v-if="row.phone">{{ row.phone }}</span>
                                    <template v-if="row.ref">
                                        <span v-if="row.phone" aria-hidden="true">·</span>
                                        <strong>{{ row.ref.label }}</strong>
                                        <span class="tm-inbox__status" :class="`is-${row.ref.status}`">{{ statusOf(row.ref) }}</span>
                                    </template>
                                </span>
                                <span class="tm-inbox__row-bottom">
                                    <span class="tm-inbox__preview">
                                        <template v-if="row.last_author === 'staff'">{{ t('messages.you') }}: </template>{{ row.last_body }}
                                    </span>
                                    <span v-if="timerOf(row)" class="tm-inbox__timer" :class="`is-${timerOf(row)!.state}`">
                                        <Icon name="clock" :size="12" />{{ timerOf(row)!.text }}
                                    </span>
                                    <span v-if="row.unread" class="tm-inbox__badge">{{ row.unread }}</span>
                                </span>
                            </span>
                        </button>
                    </div>
                </aside>

                <section class="tm-inbox__thread">
                    <template v-if="selected">
                        <header class="tm-inbox__thread-head">
                            <button type="button" class="tm-inbox__back" :aria-label="t('messages.inboxTitle')" @click="selected = ''"><Icon name="chevron-left" :size="18" /></button>
                            <span class="tm-inbox__avatar" aria-hidden="true">{{ initials(current?.name ?? '') }}</span>
                            <span class="tm-inbox__thread-who">
                                <strong>{{ current?.name }}</strong>
                                <span>{{ current?.phone || current?.email }}</span>
                            </span>
                            <span v-if="current" class="tm-inbox__thread-side">
                                <NuxtLink v-if="current.ref" :to="refLink(current.ref)" class="tm-inbox__ref">
                                    {{ current.ref.label }}
                                    <span class="tm-inbox__status" :class="`is-${current.ref.status}`">{{ statusOf(current.ref) }}</span>
                                </NuxtLink>
                                <span v-if="current.manager" class="tm-inbox__owner">{{ t('messages.inbox.owner') }}: <strong>{{ current.manager.name }}</strong></span>
                                <span v-if="timerOf(current)" class="tm-inbox__timer is-large" :class="`is-${timerOf(current)!.state}`">
                                    <Icon name="clock" :size="14" />{{ timerOf(current)!.state === 'late' ? t('messages.inbox.late', { time: timerOf(current)!.text }) : t('messages.inbox.replyIn', { time: timerOf(current)!.text }) }}
                                </span>
                            </span>
                        </header>
                        <ClientChat :client-id="selected" @read="markRead" @sent="answered" />
                    </template>
                    <div v-else class="tm-inbox__empty">
                        <span class="tm-inbox__empty-icon" aria-hidden="true"><Icon name="mail" :size="24" /></span>
                        <p>{{ t('messages.pick') }}</p>
                    </div>
                </section>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import ClientChat from '~/modules/messages/components/clientChat/ClientChat.vue'
import PushPrompt from '~/modules/messages/components/pushPrompt/PushPrompt.vue'
import { useMessagesRepository } from '~/modules/messages/repositories'
import { useMessageStream } from '~/modules/messages/hooks/use-message-stream'
import { useAuthSession } from '~/modules/auth/hooks/use-auth-session'
import { REPLY_WINDOW_MS } from '~/modules/messages/contracts/messages'
import type { IInboxRef, IInboxRow } from '~/modules/messages/contracts/messages'

type InboxTab = 'all' | 'unread' | 'waiting' | 'mine'

const TAB_KEYS: InboxTab[] = ['all', 'unread', 'waiting', 'mine']
const SEARCH_DELAY_MS = 300

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const { user } = useAuthSession()
const { inbox } = useMessagesRepository()

const query = ref('')
const applied = ref('')
const activeTab = ref<InboxTab>(TAB_KEYS.includes(route.query.tab as InboxTab) ? route.query.tab as InboxTab : 'all')
const managerId = ref('')
const now = ref(Date.now())

let searchTimer: ReturnType<typeof setTimeout> | null = null

watch(query, (value) => {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => { applied.value = value.trim() }, SEARCH_DELAY_MS)
})

const { data, status, refresh } = useAsyncData('cms:inbox', () => inbox(applied.value), { default: () => [] as IInboxRow[], watch: [applied] })

const rows = computed(() => data.value ?? [])
const me = computed(() => user.value?.get('id') ?? '')
const totalUnread = computed(() => rows.value.reduce((sum, row) => sum + row.unread, 0))

const managers = computed(() => {
    const seen = new Map<string, string>()

    for (const row of rows.value) if (row.manager) seen.set(row.manager.id, row.manager.name)

    return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
})

const byManager = computed(() => rows.value.filter((row) => {
    if (!managerId.value) return true
    if (managerId.value === 'none') return !row.manager

    return row.manager?.id === managerId.value
}))

const inTab = (row: IInboxRow, tab: InboxTab): boolean => {
    if (tab === 'unread') return row.unread > 0
    if (tab === 'waiting') return Boolean(row.awaiting_since)
    if (tab === 'mine') return row.manager?.id === me.value

    return true
}

const tabs = computed(() => TAB_KEYS.map(key => ({ key, count: byManager.value.filter(row => inTab(row, key)).length })))
const visible = computed(() => byManager.value.filter(row => inTab(row, activeTab.value)))
const waitingCount = computed(() => rows.value.filter(row => row.awaiting_since).length)

const selected = computed({
    get: () => (typeof route.query.client === 'string' ? route.query.client : ''),
    set: (value: string) => { void router.replace({ query: { ...route.query, client: value || undefined } }) },
})

const current = computed(() => rows.value.find(row => row.client_id === selected.value))

const open = (id: string) => { selected.value = id }

function markRead() {
    const row = rows.value.find(entry => entry.client_id === selected.value)

    if (row?.unread) {
        row.unread = 0
        triggerRef(data)
    }
}

function answered() {
    const row = rows.value.find(entry => entry.client_id === selected.value)

    if (row?.awaiting_since) {
        row.awaiting_since = null
        triggerRef(data)
    }
}

const DAY_MS = 24 * 60 * 60 * 1000

const clock = (ms: number): string => {
    if (ms >= DAY_MS) return t('messages.inbox.days', { n: Math.floor(ms / DAY_MS) })

    const total = Math.floor(ms / 1000)
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = String(total % 60).padStart(2, '0')

    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`
}

function timerOf(row: IInboxRow | undefined): { state: 'ok' | 'soon' | 'late', text: string } | null {
    if (!row?.awaiting_since) return null

    const left = REPLY_WINDOW_MS - (now.value - Date.parse(row.awaiting_since))

    if (left <= 0) return { state: 'late', text: `+${clock(-left)}` }

    return { state: left <= 60_000 ? 'soon' : 'ok', text: clock(left) }
}

const statusOf = (ref: IInboxRef): string => t(ref.kind === 'order' ? `cms.orders.status.${ref.status}` : `cms.leads.status.${ref.status}`)

const refLink = (ref: IInboxRef): string => localePath(ref.kind === 'order' ? `/app/orders/${ref.id}` : `/app/leads/${ref.id}`)

const initials = (name: string) => name.split(/\s+/).map(part => part[0] ?? '').join('').slice(0, 2).toUpperCase()

const when = (value: string) => {
    const at = new Date(value)
    const today = new Date().toDateString() === at.toDateString()

    return new Intl.DateTimeFormat(locale.value, today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }).format(at)
}

let poll: ReturnType<typeof setInterval> | null = null
let tick: ReturnType<typeof setInterval> | null = null

const { onEvent } = useMessageStream()

onEvent(() => { void refresh() })

onMounted(() => {
    poll = setInterval(() => { if (!document.hidden) void refresh() }, 60000)
    tick = setInterval(() => { if (!document.hidden && waitingCount.value) now.value = Date.now() }, 1000)
})

onBeforeUnmount(() => {
    if (poll) clearInterval(poll)
    if (tick) clearInterval(tick)
    if (searchTimer) clearTimeout(searchTimer)
})

useSeoMeta({ title: () => t('messages.inboxTitle'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_inbox.scss';
</style>
