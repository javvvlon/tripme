<template>
    <div class="tm-order-signing">
        <p v-if="loading" class="tm-order-signing__loading">{{ t('cms.loading') }}</p>

        <template v-else-if="view">
            <div class="tm-order-signing__main">
                <section class="tm-order-signing__status" :class="`is-${current?.status ?? (ready ? 'ready' : 'blocked')}`">
                    <span class="tm-order-signing__dot" aria-hidden="true" />

                    <template v-if="current?.status === 'sent'">
                        <span class="tm-order-signing__status-text">
                            <strong>{{ t('cms.orders.signing.waiting', { n: current.version }) }}</strong>
                            <span>{{ t('cms.orders.signing.sentAt', { at: when(current.sent_at) }) }}</span>
                        </span>
                        <Button size="sm" variant="secondary" :loading="working === 'remind'" :disabled="Boolean(working) || busy" @click="remind">{{ t('cms.orders.signing.remind') }}</Button>
                        <Button size="sm" variant="danger-quiet" :loading="working === 'withdraw'" :disabled="Boolean(working) || busy" @click="confirmWithdraw">{{ t('cms.orders.signing.withdraw') }}</Button>
                    </template>

                    <template v-else-if="current?.status === 'signed'">
                        <span class="tm-order-signing__status-text">
                            <strong>{{ t('cms.orders.signing.signed', { n: current.version }) }}</strong>
                            <span>{{ t('cms.orders.signing.signedAt', { at: when(current.signed_at), phone: current.signer?.phone ?? '' }) }}</span>
                        </span>
                        <Button v-if="current.document_id" size="sm" variant="secondary" icon="doc" @click="emit('openDocument', current.document_id)">{{ t('cms.orders.signing.pdf') }}</Button>
                    </template>

                    <template v-else>
                        <span class="tm-order-signing__status-text">
                            <strong>{{ ready ? t('cms.orders.signing.readyTitle') : t('cms.orders.signing.notReadyTitle') }}</strong>
                            <span v-if="ready">{{ t('cms.orders.signing.readyText') }}</span>
                            <span v-else-if="travellersDirty || termsDirty">{{ t('cms.orders.signing.saveFirst') }}</span>
                            <ul v-else class="tm-order-signing__issues">
                                <li v-for="(issue, i) in view.readiness" :key="i">{{ issueText(issue) }}</li>
                            </ul>
                        </span>
                        <Button size="sm" :loading="working === 'send'" :disabled="!ready || Boolean(working) || busy" @click="send">{{ t('cms.orders.signing.send') }}</Button>
                    </template>
                </section>

                <section class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.orders.signing.travellers') }}</h2>
                        <div class="tm-cms-order__group-actions">
                            <SelectMenu
                                v-if="saved.length"
                                :model-value="''"
                                :options="profileOptions"
                                :placeholder="t('cms.orders.fromProfile')"
                                size="sm" align="right"
                                @update:model-value="fromProfile"
                            />
                            <Button size="sm" variant="ghost" icon="plus" @click="addTraveller()">{{ t('cms.orders.signing.addTraveller') }}</Button>
                        </div>
                    </header>

                    <div class="tm-cms-order__panel">
                        <p class="tm-order-signing__muted">{{ travellers.length ? t('cms.orders.signing.latinHint') : t('cms.orders.signing.noTravellers') }}</p>

                        <div v-for="traveller in travellers" :key="traveller.key" class="tm-order-signing__traveller">
                            <Input v-model="traveller.lastName" :label="t('cms.orders.signing.lastName')" placeholder="RAKHIMOV" dense />
                            <Input v-model="traveller.firstName" :label="t('cms.orders.signing.firstName')" placeholder="TIMUR" dense />
                            <Input v-model="traveller.birthDate" type="date" :label="t('cms.orders.signing.birthDate')" dense />
                            <Input v-model="traveller.passportNumber" :label="t('cms.orders.fields.passport')" placeholder="AA1234567" dense />
                            <Input v-model="traveller.passportExpiresAt" type="date" :label="t('cms.orders.fields.passportExpires')" dense />
                            <Tooltip :text="t('cms.orders.signing.removeTraveller')" align="end">
                                <button type="button" class="tm-order-signing__drop" :aria-label="t('cms.orders.signing.removeTraveller')" @click="removeTraveller(traveller.key)">
                                    <Icon name="trash" :size="15" />
                                </button>
                            </Tooltip>
                        </div>

                        <div v-if="travellersDirty" class="tm-order-signing__save">
                            <Button size="sm" :loading="working === 'travellers'" :disabled="Boolean(working)" @click="saveTravellers">{{ t('cms.save') }}</Button>
                        </div>
                    </div>
                </section>

                <section class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.orders.signing.terms') }}</h2>
                        <span class="tm-order-signing__source">
                            {{ t(`cms.orders.signing.source.${view.terms_source}`) }} ·
                            <NuxtLink :to="localePath('/app/operators')">{{ t('cms.orders.signing.editTemplate') }}</NuxtLink>
                        </span>
                    </header>

                    <div class="tm-cms-order__panel">
                        <textarea
                            :id="termsId" v-model="terms"
                            class="tm-cms-order__textarea" rows="5" maxlength="4000"
                            :aria-label="t('cms.orders.signing.terms')"
                            :placeholder="t('cms.orders.signing.termsPlaceholder')"
                        />
                        <p v-if="operatorTerm && !termsDirty" class="tm-cms-order__warning" role="alert">
                            <Icon name="shield" :size="15" />{{ t('cms.orders.signing.operatorNamed', { term: operatorTerm }) }}
                        </p>
                        <p class="tm-order-signing__lock"><Icon name="eye" :size="14" />{{ t('cms.orders.signing.termsNote') }}</p>
                        <div v-if="termsDirty" class="tm-order-signing__save">
                            <Button size="sm" :loading="working === 'terms'" :disabled="Boolean(working)" @click="saveTerms">{{ t('cms.save') }}</Button>
                        </div>
                    </div>
                </section>

                <section v-if="view.history.length" class="tm-cms-order__group">
                    <header class="tm-cms-order__group-head">
                        <h2>{{ t('cms.orders.signing.versions') }}</h2>
                    </header>

                    <div class="tm-cms-order__panel tm-order-signing__versions">
                        <table class="tm-order-signing__table">
                            <thead>
                                <tr>
                                    <th scope="col">{{ t('cms.orders.signing.columns.version') }}</th>
                                    <th scope="col">{{ t('cms.orders.signing.columns.changes') }}</th>
                                    <th scope="col">{{ t('cms.orders.signing.columns.status') }}</th>
                                    <th scope="col">{{ t('cms.orders.signing.columns.when') }}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="row in view.history" :key="row.id">
                                    <th scope="row" class="tm-order-signing__version">v{{ row.version }}</th>
                                    <td>
                                        <template v-if="row.signer">
                                            {{ t('cms.orders.signing.signedFrom', { phone: row.signer.phone }) }}
                                            <template v-if="row.document_id"> · <button type="button" class="tm-order-signing__link" @click="emit('openDocument', row.document_id)">PDF</button></template>
                                        </template>
                                        <template v-else-if="row.changes.length">{{ row.changes.map(change => t(`account.sign.changed.fields.${change}`)).join(', ') }}</template>
                                        <template v-else>{{ t('cms.orders.signing.first') }}</template>
                                    </td>
                                    <td><span class="tm-order-signing__pill" :class="`is-${row.status}`">{{ t(`cms.orders.signing.status.${row.status}`) }}</span></td>
                                    <td class="tm-order-signing__when">{{ when(row.signed_at ?? row.closed_at ?? row.sent_at) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <aside class="tm-order-signing__aside">
                <section v-if="current?.status === 'sent'" class="tm-order-signing__card is-qr">
                    <h2 class="tm-order-signing__card-title">{{ t('cms.orders.signing.office') }}</h2>
                    <img v-if="qr" :src="qr" class="tm-order-signing__qr" :alt="t('cms.orders.signing.qrLabel')" width="168" height="168">
                    <p class="tm-order-signing__card-text">{{ t('cms.orders.signing.officeText') }}</p>
                    <Button size="sm" variant="secondary" icon="copy" @click="copyLink">{{ t('cms.orders.signing.copyLink') }}</Button>
                </section>

                <section v-if="view.paper_allowed" class="tm-order-signing__card is-paper">
                    <strong class="tm-order-signing__paper-title">{{ t('cms.orders.signing.paper') }}</strong>
                    <p class="tm-order-signing__card-text">{{ view.online ? t('cms.orders.signing.paperAdmin') : t('cms.orders.signing.paperText') }}</p>
                    <button type="button" class="tm-order-signing__link" :disabled="busy" @click="file?.click()">{{ t('cms.orders.signing.paperUpload') }}</button>
                    <input ref="file" type="file" class="tm-order-signing__file" accept="application/pdf,image/png,image/jpeg,image/webp" @change="onFile">
                </section>
            </aside>
        </template>
    </div>
</template>

<script setup lang="ts">
import Button from '~/shared/components/button/Button.vue'
import Icon from '~/shared/components/icon/Icon.vue'
import Input from '~/shared/components/input/Input.vue'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import Tooltip from '~/shared/components/tooltip/Tooltip.vue'
import type { IReadinessIssue } from '~/modules/leads/contracts/signing'
import { useOrderSigning } from './OrderSigning.hooks'
import type { IOrderSigningProps } from './OrderSigning.d'

const props = defineProps<IOrderSigningProps>()

const emit = defineEmits<{ changed: [], openDocument: [id: string], contract: [file: File] }>()

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { ask } = useConfirm()
const termsId = useId()

const {
    view, loading, working, travellers, terms, qr, operatorTerm, travellersDirty, termsDirty, ready,
    load, saveTravellers, saveTerms, send, remind, withdraw, addTraveller, removeTraveller, copyLink,
} = useOrderSigning(() => props.orderId, () => emit('changed'))

const current = computed(() => view.value?.current ?? null)

const profileOptions = computed(() => [
    { value: '', label: t('cms.orders.fromProfile') },
    ...props.saved.map(traveller => ({ value: traveller.id, label: `${traveller.last_name} ${traveller.first_name}${traveller.passport_number ? ` · ${traveller.passport_number}` : ''}` })),
])

function fromProfile(id: string) {
    const traveller = props.saved.find(entry => entry.id === id)

    if (traveller) addTraveller(traveller)
}

function issueText(issue: IReadinessIssue): string {
    return t(`cms.orders.signing.issues.${issue.code}`, { traveller: issue.traveller ?? '', term: issue.term ?? '' })
}

const when = (value: string | null | undefined): string =>
    formatDate(value, locale.value, { dateStyle: 'medium', timeStyle: 'short' })

async function confirmWithdraw() {
    if (!await ask({
        title: t('cms.orders.signing.withdrawTitle'),
        description: t('cms.orders.signing.withdrawText'),
        confirmLabel: t('cms.orders.signing.withdraw'),
    })) return

    await withdraw()
}

const file = useTemplateRef<HTMLInputElement>('file')

function onFile(event: Event) {
    const input = event.target as HTMLInputElement
    const picked = input.files?.[0]

    if (picked) emit('contract', picked)

    input.value = ''
}

defineExpose({ load })
</script>

<style lang="scss">
@use './_order-signing.scss';
</style>
