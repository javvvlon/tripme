<template>
    <section class="tm-contact">
        <div class="container-wide">
            <div class="tm-contact__panel">
                <div class="tm-contact__intro">
                    <h2 class="tm-contact__title">{{ t('contact.title') }}</h2>
                    <p class="tm-contact__lead">{{ t('contact.lead') }}</p>

                    <ul class="tm-contact__channels">
                        <li v-for="channel in CONTACT_CHANNELS" :key="channel.key" class="tm-contact__channel">
                            <span class="tm-contact__icon" aria-hidden="true">
                                <Icon :name="channel.icon" :size="20" />
                            </span>

                            <h3 class="tm-contact__channel-name">{{ t(`contact.channels.${channel.key}`) }}</h3>

                            <a v-if="channel.href" :href="channel.href" class="tm-contact__channel-value">
                                {{ valueOf(channel) }}
                            </a>
                            <p v-else class="tm-contact__channel-value">{{ valueOf(channel) }}</p>
                            <p v-if="'hintKey' in channel" class="tm-contact__channel-hint">{{ t(channel.hintKey, { hours: t('footer.hours') }) }}</p>
                            <p v-if="'supportKey' in channel" class="tm-contact__channel-hint is-support">{{ t(channel.supportKey) }}</p>
                        </li>
                    </ul>
                </div>

                <form class="tm-contact__form" novalidate @submit.prevent="submit">
                    <div class="tm-contact__names">
                        <Input
                            v-model="form.firstName"
                            :label="t('contact.fields.firstName')"
                            :placeholder="t('contact.fields.firstName')"
                            :error="touched.firstName ? errors.firstName : ''"
                            autocomplete="given-name"
                            required
                            @blur="validation.touch('firstName')"
                        />

                        <Input
                            v-model="form.lastName"
                            :label="t('contact.fields.lastName')"
                            :placeholder="t('contact.fields.lastName')"
                            autocomplete="family-name"
                        />
                    </div>

                    <PhoneInput
                        :id="phoneId"
                        v-model="form.phone"
                        :label="t('contact.fields.phone')"
                        :error="touched.phone ? errors.phone : ''"
                        required
                        @blur="validation.touch('phone')"
                    />

                    <div class="tm-contact__field">
                        <label :for="messageId" class="tm-contact__label">{{ t('contact.fields.message') }}</label>

                        <textarea
                            :id="messageId" v-model="form.message"
                            class="tm-contact__textarea" rows="5"
                            :maxlength="MESSAGE_MAX"
                            :placeholder="t('contact.fields.messagePlaceholder')"
                        />
                    </div>

                    <ConsentCheck
                        v-model="form.consent"
                        :error="touched.consent ? errors.consent : ''"
                        @update:model-value="validation.touch('consent')"
                    />

                    <p v-if="error" class="tm-contact__error" role="alert">{{ error }}</p>
                    <p v-else-if="sent" class="tm-contact__sent" role="status">{{ t('contact.sent') }}</p>

                    <Button type="submit" size="lg" block :disabled="sending">
                        {{ sending ? t('contact.sending') : t('contact.submit') }}
                    </Button>
                </form>
            </div>

            <p class="tm-contact__requisites">
                {{ t('contact.requisites', { tin: AGENCY_TIN, license: AGENCY_LICENSE, address: LEGAL_ADDRESS[locale as TLocale] }) }}
            </p>
        </div>
    </section>
</template>

<script setup lang="ts">
import PhoneInput from '~/shared/components/phoneInput/PhoneInput.vue'
import type { TLocale } from '~/shared/config/locales'
import { AGENCY_LICENSE, AGENCY_TIN, LEGAL_ADDRESS } from '~/shared/config/brand'
import { CONTACT_CHANNELS, MESSAGE_MAX } from './ContactPanel.config'
import { useContactForm } from './ContactPanel.hooks'

const { t, locale } = useI18n()

const valueOf = (channel: typeof CONTACT_CHANNELS[number]): string =>
  'address' in channel ? channel.address[locale.value as TLocale] : t(channel.valueKey)

const { form, validation, sending, sent, error, submit } = useContactForm()
const { errors, touched } = validation

const phoneId = useId()
const messageId = useId()
</script>

<style lang="scss">
@use './_contact-panel.scss';
</style>
