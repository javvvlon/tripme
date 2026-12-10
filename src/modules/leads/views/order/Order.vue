<template>
    <div class="tm-cms-order">
        <NuxtLink :to="backTo" class="tm-cms-order__back">
            <Icon name="chevron-left" :size="18" />{{ t('cms.orders.back') }}
        </NuxtLink>

        <EditorSkeleton v-if="status === 'pending'" variant="form" />

        <p v-else-if="!order" class="tm-cms-order__empty">{{ t('cms.orders.missing') }}</p>

        <template v-else>
            <header class="tm-cms-order__head">
                <div class="tm-cms-order__heading">
                    <h1 class="tm-cms-order__number">{{ order.ref }}</h1>
                    <p class="tm-cms-order__sub">
                        <strong v-if="order.traveller_name">{{ order.traveller_name }}</strong>
                        <span>{{ t('cms.orders.createdOn', { date: fullDate(order.created_at) }) }}</span>
                    </p>
                </div>

                <div class="tm-cms-order__head-actions">
                    <PaymentBadge :status="order.payment_status ?? 'unpaid'" />

                    <SelectMenu
                        :model-value="order.status"
                        :options="statusOptions"
                        :tone="order.status"
                        :disabled="saving"
                        align="right"
                        @update:model-value="change($event as OrderStatus)"
                    />

                    <ChatButton v-if="order.client_id" :client-id="order.client_id" :client-name="order.traveller_name" />
                    <MoreMenu v-if="!order.archived_at" :label="t('cms.more')" :items="moreItems" @select="onMore" />
                </div>
            </header>

            <section v-if="order.archived_at" class="tm-cms-archived" role="status">
                <Icon name="folder" :size="18" />
                <span>{{ t('cms.archive.orderSince', { date: fullDate(order.archived_at) }) }}</span>
                <Button type="button" size="sm" variant="secondary" icon="undo" @click="restore">{{ t('cms.archive.restore') }}</Button>
            </section>

            <p v-if="saved" class="tm-cms-order__saved" role="status">{{ t('cms.saved') }}</p>

            <section v-if="order.status === 'cancelled'" class="tm-cms-order__outcome" role="status">
                <span class="tm-cms-order__outcome-glyph"><Icon name="close" :size="18" /></span>
                <span class="tm-cms-order__outcome-text">
                    <strong>{{ t('cms.orders.cancel.done') }}</strong>
                    <span v-if="order.cancel_reason">{{ order.cancel_reason }}</span>
                </span>
            </section>

            <section v-else-if="cancelling" class="tm-cms-order__cancel">
                <label :for="cancelId" class="tm-cms-order__cancel-label">{{ t('cms.orders.cancel.reason') }}</label>
                <textarea
                    :id="cancelId" v-model="cancelReason"
                    class="tm-cms-order__textarea" rows="2" maxlength="500"
                    :placeholder="t('cms.orders.cancel.placeholder')"
                />
                <div class="tm-cms-order__cancel-actions">
                    <Button size="sm" variant="ghost" :disabled="saving" @click="cancelling = false">
                        {{ t('cms.orders.cancel.keep') }}
                    </Button>
                    <Button size="sm" variant="danger" :disabled="saving || !cancelReason.trim()" @click="confirmCancel">
                        {{ t('cms.orders.cancel.confirm') }}
                    </Button>
                </div>
            </section>

            <OrderChecklist
                v-if="order.confirmation && order.status !== 'cancelled' && order.status !== 'completed'"
                :confirmation="order.confirmation"
                :status="order.status"
                :busy="saving || contractBusy"
                class="tm-cms-order__checklist"
                @confirm="confirmOrder"
                @request="change('requested')"
                @go="goTo"
            />

            <Tabs v-model="tab" :items="tabItems" variant="segment" :aria-label="order.ref" class="tm-cms-order__tabs" />

            <div v-show="tab === 'services'" class="tm-cms-order__pane">
                <OrderItems
                    ref="itemsBlock"
                    :items="order.items ?? []"
                    :busy="rateBusy"
                    :locked="order.status === 'cancelled' || order.status === 'completed'"
                    :start="order.check_in"
                    :end="order.return_date"
                    @confirm="confirmService"
                    @save="saveService"
                    @remove="removeService"
                    @issue="issueService"
                />

                <GiftOffer
                    v-if="giftAllowed"
                    :order-id="order.uuid"
                    :version="financeVersion"
                    :busy="rateBusy"
                    @add="addGiftLines"
                />

                <EsimOffer v-if="TRIP_STATUSES.includes(order.status)" :country="order.country" staff />

                <section v-if="links.search || links.booking || links.hotel" class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.leads.sections.offer') }}</h2>
                    </header>

                    <div class="tm-cms-order__list">
                        <NuxtLink v-if="links.search" :to="links.search" class="tm-cms-order__item is-nav">
                            <span class="tm-cms-order__glyph"><Icon name="search" :size="15" /></span>
                            <span class="tm-cms-order__item-main">{{ t('cms.leads.offer.repeatSearch') }}</span>
                            <Icon name="chevron-right" :size="16" class="tm-cms-order__chevron" />
                        </NuxtLink>

                        <a v-if="links.booking" :href="links.booking" target="_blank" rel="noopener" class="tm-cms-order__item is-nav">
                            <span class="tm-cms-order__glyph"><Icon name="briefcase" :size="15" /></span>
                            <span class="tm-cms-order__item-main">{{ t('cms.leads.openAtOperator') }}</span>
                            <Icon name="arrow-up-right" :size="15" class="tm-cms-order__chevron" />
                        </a>

                        <a v-if="links.hotel" :href="links.hotel" target="_blank" rel="noopener" class="tm-cms-order__item is-nav">
                            <span class="tm-cms-order__glyph"><Icon name="bed" :size="15" /></span>
                            <span class="tm-cms-order__item-main">{{ t('cms.leads.openHotelPage') }}</span>
                            <Icon name="arrow-up-right" :size="15" class="tm-cms-order__chevron" />
                        </a>
                    </div>
                </section>
            </div>

            <div v-show="tab === 'finance'" class="tm-cms-order__pane">
                <OrderFinance
                    ref="financeBlock"
                    :order-id="order.uuid"
                    :version="financeVersion"
                    @changed="moneyChanged"
                />
            </div>

            <form v-show="tab === 'details'" class="tm-cms-order__pane" novalidate @submit.prevent="submit">
                <section class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.orders.sections.traveller') }}</h2>
                        <SelectMenu
                            v-if="savedTravellers.length"
                            :model-value="''"
                            :options="travellerOptions"
                            :placeholder="t('cms.orders.fromProfile')"
                            size="sm" align="right"
                            @update:model-value="useTraveller"
                        />
                    </header>

                    <div class="tm-cms-order__panel">
                        <div class="tm-cms-order__row">
                            <Input v-model="draft.travellerName" :label="t('cms.orders.fields.traveller')" />
                            <Input v-model="draft.passportId" :label="t('cms.orders.fields.passport')" placeholder="AA1234567" />
                            <Input v-model="draft.passportExpiresAt" type="date" :label="t('cms.orders.fields.passportExpires')" />
                        </div>

                        <p v-if="passportWarning" class="tm-cms-order__warning">
                            <Icon name="shield" :size="15" />{{ passportWarning }}
                        </p>
                    </div>
                </section>

                <section class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.orders.sections.trip') }}</h2>
                    </header>

                    <div class="tm-cms-order__panel">
                        <div class="tm-cms-order__row">
                            <Input v-model="draft.country" :label="t('cms.orders.fields.country')" />
                            <Input v-model="draft.hotelName" :label="t('cms.orders.fields.hotel')" />
                            <Input v-model="draft.supplierName" :label="t('cms.orders.fields.operator')" />
                        </div>

                        <div class="tm-cms-order__row is-four">
                            <Input v-model="draft.checkIn" type="date" :label="t('cms.orders.fields.departure')" />
                            <Input v-model="draft.returnDate" type="date" :label="t('cms.orders.fields.return')" />
                            <Input v-model="draft.nights" type="number" :label="t('cms.orders.fields.nights')" />
                            <Input v-model="draft.adults" type="number" :label="t('cms.orders.fields.adults')" />
                        </div>

                        <div class="tm-cms-order__row is-four">
                            <Input v-model="draft.children" type="number" :label="t('cms.orders.fields.children')" />
                            <PriceInput
                                v-model="draft.priceAmount"
                                :label="t('cms.orders.fields.price')"
                                :currency="draft.priceCurrency"
                            />
                            <CurrencySelect v-model="draft.priceCurrency" :label="t('cms.orders.fields.currency')" />
                            <Input v-model="draft.dealDate" type="date" :label="t('cms.orders.fields.dealDate')" />
                        </div>
                    </div>
                </section>

                <section class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.orders.sections.booking') }}</h2>
                    </header>

                    <div class="tm-cms-order__panel">
                        <div class="tm-cms-order__row">
                            <Input
                                v-model="draft.supplierOrderId"
                                :label="t('cms.orders.fields.supplierOrder')"
                                :hint="t('cms.orders.fields.supplierOrderHint')"
                            />
                            <Input v-model="draft.branch" :label="t('cms.orders.fields.branch')" />
                            <Combobox
                                v-if="elevated"
                                :model-value="order.manager_id ?? ''"
                                variant="field"
                                :label="t('cms.ownership.column')"
                                :options="assignOptions"
                                :placeholder="t('cms.ownership.assignPlaceholder')"
                                :disabled="saving"
                                @update:model-value="assignManager"
                            />
                            <div v-else class="tm-cms-order__owner">
                                <span class="tm-cms-order__label">{{ t('cms.ownership.column') }}</span>
                                <strong>{{ order.manager_id === me ? t('cms.ownership.you') : order.manager_name || '—' }}</strong>
                            </div>
                        </div>

                        <div class="tm-cms-order__field">
                            <label :for="noteId" class="tm-cms-order__label">{{ t('cms.orders.fields.note') }}</label>
                            <textarea :id="noteId" v-model="draft.note" class="tm-cms-order__textarea" rows="3" />
                        </div>
                    </div>
                </section>

                <footer class="tm-cms-order__foot">
                    <Button type="submit" :disabled="saving">
                        {{ saving ? t('cms.saving') : t('cms.save') }}
                    </Button>
                </footer>
            </form>

            <div v-show="tab === 'signing'" class="tm-cms-order__pane">
                <OrderSigning
                    ref="signingBlock"
                    :order-id="order.uuid"
                    :saved="savedTravellers"
                    :busy="contractBusy"
                    @changed="signingChanged"
                    @open-document="openDocument"
                    @contract="attachContract"
                />
            </div>

            <section v-show="tab === 'documents'" class="tm-cms-order__group tm-cms-order__pane">
                <header class="tm-cms-order__group-head">
                    <h2>{{ t('cms.orders.documents.title') }}</h2>

                    <div class="tm-cms-order__group-actions">
                        <Button
                            size="sm" variant="tinted" icon="doc"
                            :disabled="Boolean(working)"
                            @click="quoteOpen = true"
                        >
                            {{ t('cms.orders.documents.offer') }}
                        </Button>

                        <Button
                            size="sm" variant="ghost" icon="doc"
                            :disabled="Boolean(working)"
                            @click="generate('invoice')"
                        >
                            {{ working === 'invoice' ? t('cms.orders.documents.making') : t('cms.orders.documents.invoice') }}
                        </Button>

                        <Button
                            size="sm" variant="ghost" icon="upload"
                            :disabled="Boolean(working)"
                            @click="file?.click()"
                        >
                            {{ working === 'attachment' ? t('cms.orders.documents.attaching') : t('cms.orders.documents.attach') }}
                        </Button>

                        <input
                            ref="file"
                            type="file" class="tm-cms-order__doc-input"
                            :accept="ACCEPTED_DOCUMENTS"
                            @change="onFile"
                        >
                    </div>
                </header>

                <div v-if="documentsLoading || !documents.length" class="tm-cms-order__list">
                    <p class="tm-cms-order__item is-quiet">
                        {{ documentsLoading ? t('cms.loading') : t('cms.orders.documents.empty') }}
                    </p>
                </div>

                <ul v-else class="tm-cms-order__list">
                    <li v-for="document in documents" :key="document.id" class="tm-cms-order__item">
                        <span class="tm-cms-order__glyph" :class="`is-${document.kind}`"><Icon name="doc" :size="15" /></span>

                        <span class="tm-cms-order__item-main">
                            <button
                                type="button" class="tm-cms-order__doc-name"
                                :aria-busy="openingDocument === document.id ? 'true' : undefined"
                                @click="openDocument(document.id)"
                            >
                                {{ document.name }}
                            </button>
                            <span class="tm-cms-order__item-sub">
                                {{ t(`cms.orders.documents.kinds.${document.kind}`) }} · {{ weight(document.size) }} · {{ fullDate(document.created_at) }}
                            </span>
                        </span>

                        <Tooltip :text="t('cms.orders.documents.remove')" align="end">
                            <button
                                type="button" class="tm-cms-order__doc-drop"
                                :aria-label="t('cms.orders.documents.remove')"
                                @click="dropDocument(document)"
                            >
                                <Icon name="trash" :size="15" />
                            </button>
                        </Tooltip>
                    </li>
                </ul>
            </section>

            <section v-if="history.length" v-show="tab === 'history'" class="tm-cms-order__group tm-cms-order__pane">
                <header class="tm-cms-order__group-head">
                    <h2>{{ t('cms.orders.sections.history') }}</h2>
                </header>

                <ol class="tm-cms-order__list">
                    <li v-for="(event, i) in history" :key="i" class="tm-cms-order__item is-event">
                        <span class="tm-cms-order__event-when">{{ fullDate(event.at) }}</span>
                        <span class="tm-cms-order__event-move">
                            <template v-if="event.from">{{ t(`cms.orders.status.${event.from}`) }} →</template>
                            {{ t(`cms.orders.status.${event.to}`) }}
                        </span>
                        <span v-if="event.actor_name" class="tm-cms-order__event-who">{{ event.actor_name }}</span>
                        <span v-else-if="!event.actor_id && event.from" class="tm-cms-order__event-who is-auto">{{ t('cms.ownership.history.auto') }}</span>
                    </li>
                </ol>
            </section>
        </template>

        <ClientOnly>
            <QuoteModal
                v-if="order"
                v-model="quoteOpen"
                :tours="quoteTours"
                :lead-id="order.lead_id"
                :passport="order.passport_expires_at"
                :destination="quoteDestination"
                :departure="quoteDeparture"
                pdf
                :pdf-busy="working === 'offer'"
                @pdf="generate('offer')"
            />
        </ClientOnly>
    </div>
</template>

<script setup lang="ts">
import { passportProblem } from '~/modules/leads/helpers/compliance'
import { tourFromOrder } from '~/modules/leads/helpers/quote'
import QuoteModal from '~/modules/leads/components/quoteModal/QuoteModal.vue'
import { PASSPORT_MARGIN_MONTHS } from '~/modules/leads/contracts/leads'
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import OrderItems from '~/modules/leads/components/orderItems/OrderItems.vue'
import EsimOffer from '~/modules/esim/components/esimOffer/EsimOffer.vue'
import GiftOffer from '~/modules/leads/components/giftOffer/GiftOffer.vue'
import { productOf } from '~/modules/leads/helpers/product'
import ChatButton from '~/modules/messages/components/chatButton/ChatButton.vue'
import MoreMenu from '~/shared/components/moreMenu/MoreMenu.vue'
import OrderChecklist from '~/modules/leads/components/orderChecklist/OrderChecklist.vue'
import OrderSigning from '~/modules/leads/components/orderSigning/OrderSigning.vue'
import type { ChecklistTarget } from '~/modules/leads/components/orderChecklist/OrderChecklist.d'
import Tabs from '~/shared/components/tabs/Tabs.vue'
import OrderFinance from '~/modules/finance/components/orderFinance/OrderFinance.vue'
import PaymentBadge from '~/modules/finance/components/paymentBadge/PaymentBadge.vue'
import { useLeadsRepository } from '~/modules/leads/repositories'
import type { IFinanceRaw } from '~/modules/finance/contracts/finance'
import type { GiftTier, IOrderItemBody, IOrderRaw } from '~/modules/leads/contracts/leads'
import type { ITraveller } from '~/modules/account/contracts/account'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import { useOrder } from './Order.hooks'
import { useManagers } from '~/modules/leads/hooks/use-managers'
import Button from '~/shared/components/button/Button.vue'
import { formatDate } from '~/shared/helpers/format-date'
import Icon from '~/shared/components/icon/Icon.vue'
import Tooltip from '~/shared/components/tooltip/Tooltip.vue'
import PriceInput from '~/shared/components/priceInput/PriceInput.vue'
import CurrencySelect from '~/shared/components/currencySelect/CurrencySelect.vue'
import { offerLinks } from '~/modules/leads/helpers/offer'
import type { OrderStatus } from '~/modules/leads/contracts/leads'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const noteId = useId()

const {
    order, draft, status, error, saving, saved, history,
    statusOptions, change, submit, archive, restore, assignManager,
    documents, documentsLoading, working, loadDocuments, generate, attach, dropDocument, openDocument, openingDocument,
    cancelling, cancelReason, confirmCancel,
} = useOrder()

const { order: fetchOrder, orderHistory, uploadContract, confirmItem, addItem, updateItem, removeItem, issueItem, addGift } = useLeadsRepository()
const { failed: rateFailed, saved: rateSaved } = useToast()

const financeVersion = ref(0)
const rateBusy = ref(false)

const { ask } = useConfirm()

const route = useRoute()
const router = useRouter()

const TRIP_STATUSES: string[] = ['confirmed', 'paid', 'issued', 'travelling']

const TABS = ['services', 'finance', 'details', 'signing', 'documents', 'history'] as const
type OrderTab = typeof TABS[number]

const tab = computed<OrderTab>({
    get: () => (TABS.includes(route.query.tab as OrderTab) ? route.query.tab as OrderTab : 'services'),
    set: (next) => { void router.replace({ query: { ...route.query, tab: next === 'services' ? undefined : next } }) },
})

const activeServices = computed(() =>
    (order.value?.items ?? []).filter(item => item.status !== 'cancelled' && item.status !== 'rejected').length)

const tabItems = computed(() => TABS.map(value => ({
    value,
    label: value === 'services' && activeServices.value
        ? `${t('cms.orders.tabs.services')} · ${activeServices.value}`
        : value === 'documents' && documents.value.length
            ? `${t('cms.orders.tabs.documents')} · ${documents.value.length}`
            : t(`cms.orders.tabs.${value}`),
})))

const contractBusy = ref(false)

const financeBlock = useTemplateRef<{ openForm: () => void }>('financeBlock')

const signingBlock = useTemplateRef<{ load: () => Promise<void> }>('signingBlock')

async function signingChanged() {
    if (!order.value) return

    void loadDocuments()

    try {
        adoptFresh(await fetchOrder(order.value.uuid))
    }
    catch {
        return
    }
}

function goTo(target: ChecklistTarget) {
    tab.value = target

    if (target === 'finance') nextTick(() => financeBlock.value?.openForm())
}

const adoptFresh = (fresh: IOrderRaw) => {
    if (!order.value) return

    if (fresh.status !== order.value.status) {
        order.value.status = fresh.status
        rateSaved(t('cms.orders.autoStatus', { status: t(`cms.orders.status.${fresh.status}`) }))
        void orderHistory(fresh.uuid).then((events) => { history.value = events }).catch(() => undefined)
    }

    order.value.items = fresh.items
    order.value.confirmation = fresh.confirmation
    order.value.contract_signed_at = fresh.contract_signed_at
    order.value.supplier_order_id = fresh.supplier_order_id
    order.value.payment_status = fresh.payment_status
    order.value.balance_uzs = fresh.balance_uzs
    draft.supplierOrderId = fresh.supplier_order_id
    triggerRef(order)
}

async function moneyChanged(finance: IFinanceRaw) {
    if (!order.value) return

    order.value.payment_status = finance.payment_status
    order.value.balance_uzs = finance.balance_uzs
    void loadDocuments()

    try {
        adoptFresh(await fetchOrder(order.value.uuid))
    }
    catch {
        return
    }
}

async function attachContract(file: File) {
    if (!order.value) return

    contractBusy.value = true

    try {
        adoptFresh(await uploadContract(order.value.uuid, file))
        await loadDocuments()
        void signingBlock.value?.load()
        rateSaved(t('cms.orders.checklist.contractSaved'))
    }
    catch (e) {
        rateFailed(e)
    }
    finally {
        contractBusy.value = false
    }
}

async function confirmService(itemId: string, supplierRef: string) {
    if (!order.value) return

    rateBusy.value = true

    try {
        adoptFresh(await confirmItem(order.value.uuid, itemId, supplierRef))
        itemsBlock.value?.done()
        rateSaved(t('cms.orders.items.confirmed'))
    }
    catch (e) {
        rateFailed(e)
    }
    finally {
        rateBusy.value = false
    }
}

const { orderTravellers } = useLeadsRepository()

const savedTravellers = ref<ITraveller[]>([])

watch(() => order.value?.uuid, async (id) => {
    savedTravellers.value = id ? await orderTravellers(id).catch(() => []) : []
}, { immediate: true })

const travellerOptions = computed(() => [
    { value: '', label: t('cms.orders.fromProfile') },
    ...savedTravellers.value.map(traveller => ({ value: traveller.id, label: `${traveller.last_name} ${traveller.first_name}${traveller.passport_number ? ` · ${traveller.passport_number}` : ''}` })),
])

function useTraveller(id: string) {
    const traveller = savedTravellers.value.find(entry => entry.id === id)

    if (!traveller) return

    draft.travellerName = `${traveller.last_name} ${traveller.first_name}`.trim()
    draft.passportId = traveller.passport_number
    draft.passportExpiresAt = traveller.passport_expires_at ?? ''
}

const moreItems = computed(() => [{ key: 'archive', label: t('cms.archive.action'), icon: 'folder' }])

const onMore = (key: string) => { if (key === 'archive') void archive() }

const itemsBlock = useTemplateRef<{ done: () => void }>('itemsBlock')

async function changeServices(work: (orderId: string) => Promise<IOrderRaw>, message: string, documentsToo = false) {
    if (!order.value) return

    rateBusy.value = true

    try {
        adoptFresh(await work(order.value.uuid))
        financeVersion.value++
        itemsBlock.value?.done()
        rateSaved(message)

        if (documentsToo) await loadDocuments()
    }
    catch (e) {
        rateFailed(e)
    }
    finally {
        rateBusy.value = false
    }
}

const saveService = (itemId: string | null, body: IOrderItemBody) => changeServices(
    orderId => (itemId ? updateItem(orderId, itemId, body) : addItem(orderId, body)),
    itemId ? t('cms.orders.items.updated') : t('cms.orders.items.added'),
)

const removeService = (itemId: string) => changeServices(orderId => removeItem(orderId, itemId), t('cms.orders.items.removed'))

const issueService = (itemId: string, file: File | null) =>
    changeServices(orderId => issueItem(orderId, itemId, file), t('cms.orders.items.issued'), Boolean(file))

const giftAllowed = computed(() => Boolean(order.value)
    && productOf(order.value?.trip) !== 'esim'
    && !['cancelled', 'completed'].includes(order.value?.status ?? ''))

const addGiftLines = (tier: GiftTier) => changeServices(orderId => addGift(orderId, tier), t('cms.orders.gift.added'))

const CHECK_LABELS = {
    suppliers: 'cms.orders.checklist.suppliers',
    contract: 'cms.orders.checklist.contract',
    deposit: 'cms.orders.checklist.deposit',
    passport: 'cms.orders.checklist.passport',
} as const

async function confirmOrder() {
    const confirmation = order.value?.confirmation

    if (!confirmation) return

    if (!confirmation.ready) {
        if (confirmation.mode === 'enforce') return

        if (!await ask({
            title: t('cms.orders.checklist.confirmAnywayTitle'),
            description: t('cms.orders.checklist.confirmAnywayText', {
                list: confirmation.missing.map(key => t(CHECK_LABELS[key]).toLowerCase()).join('; '),
            }),
            confirmLabel: t('cms.orders.checklist.confirmAnyway'),
        })) return
    }

    await change('confirmed')
}

const { elevated, me, assignOptions } = useManagers('orders')

const cancelId = useId()

const { label } = useCatalogLabel()

const quoteOpen = ref(false)

const quoteTours = computed(() => (order.value ? [tourFromOrder(order.value)] : []))

const quoteDestination = computed(() =>
    label(String(order.value?.trip?.route_to ?? '')) || order.value?.country || '')

const quoteDeparture = computed(() => label(String(order.value?.trip?.route_from ?? ''), 'city'))

const links = computed(() => offerLinks(order.value?.trip as never))

const file = useTemplateRef<HTMLInputElement>('file')

const ACCEPTED_DOCUMENTS = [
    'application/pdf',
    'image/png', 'image/jpeg', 'image/webp',
    '.doc', '.docx', '.xls', '.xlsx',
].join(',')

const weight = (bytes: number): string =>
    bytes >= 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`

function onFile(event: Event) {
    const input = event.target as HTMLInputElement

    void attach(input.files?.[0])

    input.value = ''
}

const backTo = computed(() =>
    localePath(order.value?.lead_id ? `/app/leads/${order.value.lead_id}` : '/app/orders'))

const fullDate = (value: string | null | undefined): string =>
    formatDate(value, locale.value, { dateStyle: 'medium', timeStyle: 'short' })

const passportWarning = computed(() => {
    const problem = passportProblem({
        return_date: draft.returnDate || null,
        check_in: draft.checkIn || null,
        nights: Number(draft.nights) || 0,
        passport_expires_at: draft.passportExpiresAt || null,
    })

    if (!problem) return ''

    return t(problem === 'expired' ? 'cms.orders.passportExpired' : 'cms.orders.passportShort', {
        n: PASSPORT_MARGIN_MONTHS,
    })
})

useSeoMeta({ title: () => t('cms.orders.title'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_order.scss';
</style>
