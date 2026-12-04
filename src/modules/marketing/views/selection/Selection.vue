<template>
    <div class="tm-ad-studio">
        <EditorSkeleton v-if="status === 'pending' && !selection" variant="form" />
        <p v-else-if="!selection" class="tm-ad-studio__empty">{{ t('cms.marketing.missing') }}</p>
        <template v-else>
            <header class="tm-ad-studio__top">
                <div class="tm-ad-studio__heading">
                    <NuxtLink :to="backTo" class="tm-ad-studio__back" :aria-label="t('cms.marketing.back')">
                        <Icon name="chevron-left" :size="18" />
                    </NuxtLink>
                    <input
                        v-model="title"
                        class="tm-ad-studio__title"
                        :aria-label="t('cms.marketing.fields.title')"
                        maxlength="120"
                        @blur="saveTitle"
                        @keydown.enter="($event.target as HTMLInputElement).blur()"
                    >
                    <span class="tm-ad-studio__state">
                        <span class="tm-ad-studio__code">{{ selection.code }}</span>
                        <span :class="{ 'tm-ad-studio__leads': selection.leads }">{{ t('cms.marketing.leads', { n: selection.leads }) }}</span>
                    </span>
                </div>

                <div class="tm-ad-studio__view">
                    <label v-if="channel === 'instagram'" class="tm-ad-studio__switch">
                        <input v-model="zones" type="checkbox">
                        <span class="tm-ad-studio__switch-track" aria-hidden="true" />
                        {{ t('cms.marketing.studio.stage.zones') }}
                    </label>
                    <div v-else-if="channel === 'video'" class="tm-ad-studio__formats is-sliding" role="group" :aria-label="t('cms.marketing.preview')" :style="segment(formatIndex, formatItems.length)">
                        <button
                            v-for="item in formatItems" :key="item.value"
                            type="button"
                            class="tm-ad-studio__format"
                            :class="[`is-${item.value}`, { 'is-on': format === item.value }]"
                            :aria-pressed="format === item.value"
                            @click="format = item.value"
                        >
                            <span class="tm-ad-studio__format-shape" aria-hidden="true" />
                            {{ RATIOS[item.value] }}
                        </button>
                    </div>
                </div>

                <div class="tm-ad-studio__head-actions">
                    <Tabs v-model="language" :items="languageItems" variant="segment" :aria-label="t('cms.marketing.language')" class="tm-ad-studio__seg is-sliding" :style="segment(languageIndex, languageItems.length)" />
                    <MoreMenu v-if="moreItems.length" :label="t('cms.more')" :items="moreItems" @select="onMore" />
                    <Button icon="send" :disabled="Boolean(busy) || Boolean(selection.archived_at)" @click="publishOpen = true">{{ t('cms.marketing.publish') }}</Button>
                </div>
            </header>

            <section v-if="selection.archived_at" class="tm-cms-archived tm-ad-studio__archived" role="status">
                <Icon name="folder" :size="18" />
                <span>{{ t('cms.marketing.archivedSince', { date: day(selection.archived_at) }) }}</span>
                <Button type="button" size="sm" variant="secondary" icon="undo" :loading="busy === 'archive'" @click="restore">{{ t('cms.marketing.restore') }}</Button>
            </section>

            <div class="tm-ad-studio__body">
                <aside class="tm-ad-studio__left">
                    <StudioRail v-model="channel" :items="channelItems" :title="t('cms.marketing.studio.rail')" />

                    <section class="tm-ad-studio__group">
                        <h2 class="tm-ad-studio__heading-label">{{ t('cms.marketing.studio.selection') }}</h2>
                        <dl class="tm-ad-studio__facts">
                            <div><dt>{{ t('cms.marketing.columns.leads') }}</dt><dd>{{ selection.leads }}</dd></div>
                            <div><dt>{{ t('cms.marketing.columns.tours') }}</dt><dd>{{ selection.tours.filter(tour => tour.check_state !== 'gone').length }} / {{ selection.tours.length }}</dd></div>
                            <div v-if="selection.checked_at"><dt>{{ t('cms.marketing.pricesChecked') }}</dt><dd>{{ moment(selection.checked_at) }}</dd></div>
                        </dl>
                        <Button v-if="selection.tours.some(tour => tour.source !== 'own')" size="sm" variant="tinted" icon="undo" block :loading="busy === 'recheck'" :disabled="Boolean(busy)" @click="recheck">
                            {{ busy === 'recheck' ? t('cms.marketing.rechecking') : t('cms.marketing.recheck') }}
                        </Button>
                        <button type="button" class="tm-ad-studio__link" @click="copy(link)">
                            <span>{{ link.replace(/^https?:\/\//, '') }}</span>
                            <Icon name="copy" :size="15" />
                        </button>
                    </section>
                </aside>

                <section class="tm-ad-studio__canvas" :aria-label="current.label">
                    <header class="tm-ad-studio__canvas-bar">
                        <span class="tm-ad-studio__stage-title">
                            <h2>{{ current.label }}</h2>
                            <span>{{ stageSub }}</span>
                        </span>
                        <span class="tm-ad-studio__stage-actions">
                            <template v-if="channel === 'instagram'">
                                <Button size="sm" variant="tinted" icon="layers" :loading="busy === 'download'" :disabled="Boolean(busy)" @click="downloadAll">{{ t('cms.marketing.studio.stage.downloadThree') }}</Button>
                            </template>
                            <template v-else-if="channel === 'telegram'">
                                <Button size="sm" variant="tinted" icon="copy" :disabled="!post" @click="copy(post)">{{ t('cms.marketing.copyPost') }}</Button>
                                <Tooltip v-slot="{ tipId }" :text="t('cms.marketing.botOff')" :disabled="settings?.telegram.connected">
                                    <Button size="sm" variant="tinted" icon="telegram" :loading="busy === 'publish'" :disabled="!settings?.telegram.connected || Boolean(busy)" :aria-describedby="tipId" @click="publish">{{ t('cms.marketing.studio.stage.send') }}</Button>
                                </Tooltip>
                            </template>
                            <template v-else-if="channel === 'video'">
                                <Button size="sm" variant="tinted" icon="film" :loading="busy === 'video'" :disabled="!videoReady || Boolean(busy)" @click="renderThen(downloadVideo)">{{ t('cms.marketing.video.download') }}</Button>
                                <Tooltip v-slot="{ tipId }" :text="t('cms.marketing.botOff')" :disabled="settings?.telegram.connected">
                                    <Button size="sm" variant="tinted" icon="telegram" :loading="busy === 'publish'" :disabled="!videoReady || !settings?.telegram.connected || Boolean(busy)" :aria-describedby="tipId" @click="renderThen(publishVideo)">{{ t('cms.marketing.video.publish') }}</Button>
                                </Tooltip>
                            </template>
                            <template v-else>
                                <Button size="sm" variant="tinted" icon="copy" @click="copy(link)">{{ t('cms.marketing.copy') }}</Button>
                                <Button size="sm" variant="tinted" :href="link" target="_blank" rel="noopener" icon="arrow-up-right">{{ t('cms.marketing.open') }}</Button>
                            </template>
                        </span>
                    </header>

                    <AiGlow :active="busy === 'write' || busy === 'paint' || busy === 'templates'" class="tm-ad-studio__artboard" :class="`is-${channel}`">
                        <div v-if="channel === 'instagram'" class="tm-ad-studio__shots">
                            <figure v-for="item in formatItems" :key="item.value" class="tm-ad-studio__shot" :class="`is-${item.value}`">
                                <div class="tm-ad-studio__shot-art">
                                    <BannerCanvas :spec="specs[item.value]" />
                                    <span v-if="zones && item.value === 'story'" class="tm-ad-studio__zones" aria-hidden="true"><i class="is-top" /><i class="is-bottom" /></span>
                                </div>
                                <figcaption class="tm-ad-studio__shot-caption">
                                    <span>
                                        <strong>{{ item.label }}</strong>
                                        <span>{{ t(`cms.marketing.studio.where.${item.value}`) }}</span>
                                    </span>
                                    <IconButton icon="download" :label="t('cms.marketing.downloadFormat', { format: t(`cms.marketing.formatShort.${item.value}`) })" :disabled="Boolean(busy)" @click="downloadOne(item.value)" />
                                </figcaption>
                            </figure>
                        </div>

                        <TelegramPreview
                            v-else-if="channel === 'telegram'"
                            :image="telegramImage"
                            :caption="post"
                            :buttons="buttons"
                            :channel="settings?.telegram.channel || 'TripMe'"
                        />

                        <div v-else-if="channel === 'video'" class="tm-ad-studio__video">
                            <div class="tm-ad-studio__frame" :class="`is-${format}`">
                                <VideoStage ref="stage" :spec="motionSpec" :mood="design.mood" />
                                <Transition name="tm-ad-render">
                                    <div v-if="busy === 'video'" class="tm-ad-studio__render" role="status">
                                        <div class="tm-ad-studio__render-card">
                                            <Icon name="film" :size="22" />
                                            <strong>{{ t('cms.marketing.video.rendering') }}</strong>
                                            <span class="tm-ad-studio__render-track"><span :style="{ width: `${Math.round(videoProgress * 100)}%` }" /></span>
                                            <span class="tm-ad-studio__render-note">{{ Math.round(videoProgress * 100) }}% · {{ t('cms.marketing.video.renderNote') }}</span>
                                        </div>
                                    </div>
                                </Transition>
                            </div>
                        </div>

                        <div v-else class="tm-ad-studio__page">
                            <span class="tm-ad-studio__page-url">{{ link }}</span>
                            <div class="tm-ad-studio__page-hero" :style="selection.background && design.backdrop === 'photo' ? { backgroundImage: `url(${selection.background.url})` } : undefined">
                                <span v-if="draft[language].kicker" class="tm-ad-studio__page-kicker">{{ draft[language].kicker }}</span>
                                <strong>{{ draft[language].headline }}</strong>
                                <span>{{ draft[language].intro }}</span>
                            </div>
                            <ul class="tm-ad-studio__page-tours">
                                <li v-for="tour in selection.tours" :key="tour.offer_id" :class="{ 'is-gone': tour.check_state === 'gone' }">
                                    <span>{{ hotelOf(tour) }}</span>
                                    <strong>{{ priceOf(tour) }}</strong>
                                </li>
                            </ul>
                        </div>

                        <AiProgress :active="busy === 'write'" :title="t('cms.marketing.steps.write.title')" :note="t('cms.marketing.steps.write.note')" :steps="writeSteps" :pace="1100" />
                        <AiProgress :active="busy === 'templates'" :title="t('cms.marketing.steps.templates.title')" :note="t('cms.marketing.steps.templates.note')" :steps="templateSteps" :pace="900" />
                        <AiProgress :active="busy === 'paint'" :title="t('cms.marketing.steps.paint.title')" :note="t('cms.marketing.steps.paint.note')" :steps="paintSteps" :pace="5000" />
                    </AiGlow>

                    <p v-if="channel === 'video' && !videoReady" class="tm-ad-studio__status"><Icon name="film" :size="15" />{{ t('cms.marketing.video.unsupported') }}</p>
                    <p v-else-if="(channel === 'telegram' || channel === 'video') && !settings?.telegram.connected" class="tm-ad-studio__status"><Icon name="telegram" :size="15" />{{ t('cms.marketing.botOff') }}</p>


                    <ul v-if="channel === 'telegram' && selection.published.length" class="tm-ad-studio__history">
                        <li v-for="item in selection.published" :key="`${item.channel}-${item.message_id}`">
                            <Icon :name="item.kind === 'video' ? 'film' : 'check'" :size="13" :stroke="item.kind === 'video' ? 2 : 2.6" />
                            {{ moment(item.at) }} · {{ item.channel }} · {{ item.language.toUpperCase() }}
                        </li>
                    </ul>
                </section>

                <aside class="tm-ad-studio__right" :aria-label="t('cms.marketing.studio.settings')">
                    <header class="tm-ad-studio__inspector-head">
                        <span class="tm-ad-studio__inspector-icon" aria-hidden="true"><Icon name="settings" :size="18" /></span>
                        <span>
                            <strong>{{ t('cms.marketing.studio.settingsTitle') }}</strong>
                            <span>{{ t('cms.marketing.studio.railNote') }}</span>
                        </span>
                    </header>
                    <section v-if="channel === 'telegram'" class="tm-ad-studio__step is-channel">
                        <header class="tm-ad-studio__step-head"><h3>{{ t('cms.marketing.studio.steps.onlyTelegram') }}</h3></header>
                        <div class="tm-ad-studio__fields">
                            <Input v-model="draft[language].intro" :label="t('cms.marketing.fields.intro')" :rows="4" dense @update:model-value="edited()" />
                            <Input v-model="hashtags[language]" :label="t('cms.marketing.fields.hashtags')" dense @update:model-value="edited()" />
                        </div>
                        <span class="tm-ad-studio__label">{{ t('cms.marketing.sections.buttons') }}</span>
                        <div class="tm-ad-studio__steps is-wide">
                            <button
                                v-for="item in buttonItems" :key="item.value" type="button"
                                :class="{ 'is-on': design.buttons === item.value }"
                                :aria-pressed="design.buttons === item.value"
                                @click="setButtons(item.value)"
                            >{{ item.label }}</button>
                        </div>
                        <div v-if="withManagers" class="tm-ad-studio__managers">
                            <button
                                v-for="contact in settings?.contacts ?? []" :key="contact.id"
                                type="button"
                                class="tm-ad-studio__chip"
                                :class="{ 'is-on': selection.contacts.includes(contact.id) }"
                                :aria-pressed="selection.contacts.includes(contact.id)"
                                @click="toggleContact(contact)"
                            >
                                <Icon :name="selection.contacts.includes(contact.id) ? 'check' : 'telegram'" :size="13" />
                                {{ contact.name }}
                            </button>
                            <button type="button" class="tm-ad-studio__chip is-add" @click="openSettings('managers')">
                                <Icon name="plus" :size="13" />{{ settings?.contacts.length ? t('cms.marketing.settings.managers') : t('cms.marketing.settings.addManager') }}
                            </button>
                        </div>
                        <label class="tm-ad-studio__switch">
                            <input type="checkbox" :checked="design.footer" @change="tune({ footer: ($event.target as HTMLInputElement).checked })">
                            <span class="tm-ad-studio__switch-track" aria-hidden="true" />
                            {{ t('cms.marketing.tune.footer') }}
                        </label>
                    </section>

                    <section v-else-if="channel === 'video'" class="tm-ad-studio__step is-channel">
                        <header class="tm-ad-studio__step-head">
                            <h3>{{ t('cms.marketing.studio.steps.onlyVideo') }}</h3>
                            <span class="tm-ad-studio__hint">{{ videoFacts }}</span>
                        </header>
                        <div class="tm-ad-studio__moods">
                            <button
                                v-for="item in moodItems" :key="item.value"
                                type="button"
                                class="tm-ad-studio__mood"
                                :class="[`is-${item.value}`, { 'is-on': design.mood === item.value }]"
                                :aria-pressed="design.mood === item.value"
                                @click="setMood(item.value)"
                            >
                                <span class="tm-ad-studio__mood-wave" aria-hidden="true"><i v-for="n in 5" :key="n" /></span>
                                <strong>{{ item.title }}</strong>
                                <span>{{ item.sub }}</span>
                            </button>
                        </div>
                    </section>

                    <section class="tm-ad-studio__step">
                        <header class="tm-ad-studio__step-head">
                            <h3><span class="tm-ad-studio__step-number">1</span>{{ t('cms.marketing.studio.steps.angle') }}</h3>
                            <Tooltip v-slot="{ tipId }" :text="t('cms.marketing.aiOff')" align="end" :disabled="selection.ai">
                                <Button size="sm" variant="tinted" icon="sparkle" :loading="busy === 'write'" :disabled="!selection.ai || Boolean(busy)" :aria-describedby="tipId" @click="write">
                                    {{ variants.some(item => item.ai) ? t('cms.marketing.regenerate') : t('cms.marketing.generate') }}
                                </Button>
                            </Tooltip>
                        </header>
                        <CopyAngles :variants="variants" :current="draft[language]" :busy="busy === 'write'" :generation="generation" :picking="picking" @pick="pick" />
                        <div class="tm-ad-studio__card">
                            <label class="tm-ad-studio__row is-field">
                                <span>{{ t('cms.marketing.fields.headline') }}</span>
                                <input v-model="draft[language].headline" type="text" @input="edited()">
                            </label>
                            <label class="tm-ad-studio__row is-field">
                                <span>{{ t('cms.marketing.fields.kicker') }}</span>
                                <input v-model="draft[language].kicker" type="text" :placeholder="t('cms.marketing.fields.optional')" @input="edited()">
                            </label>
                            <label class="tm-ad-studio__row is-field">
                                <span>{{ t('cms.marketing.fields.cta') }}</span>
                                <input v-model="draft[language].cta" type="text" @input="edited()">
                            </label>
                        </div>
                    </section>

                    <section class="tm-ad-studio__step">
                        <header class="tm-ad-studio__step-head">
                            <h3><span class="tm-ad-studio__step-number">2</span>{{ t('cms.marketing.studio.steps.look') }}</h3>
                            <Tooltip v-slot="{ tipId }" :text="t('cms.marketing.aiOff')" align="end" :disabled="selection.ai">
                                <Button size="sm" variant="tinted" icon="sparkle" :loading="busy === 'templates'" :disabled="!selection.ai || Boolean(busy)" :aria-describedby="tipId" @click="lookTab = 'all'; designTemplates()">
                                    {{ t('cms.marketing.studio.steps.moreLooks') }}
                                </Button>
                            </Tooltip>
                        </header>
                        <div v-if="savedStyles.length" class="tm-ad-studio__steps is-pair is-sliding" :style="segment(lookTab === 'all' ? 0 : 1, 2)">
                            <button type="button" :class="{ 'is-on': lookTab === 'all' }" :aria-pressed="lookTab === 'all'" @click="lookTab = 'all'">{{ t('cms.marketing.studio.steps.all') }}</button>
                            <button type="button" :class="{ 'is-on': lookTab === 'mine' }" :aria-pressed="lookTab === 'mine'" @click="lookTab = 'mine'">{{ t('cms.marketing.studio.steps.mine', { n: savedStyles.length }) }}</button>
                        </div>
                        <AiGlow :active="busy === 'templates'" :label="t('cms.marketing.templates.designing')" class="tm-ad-studio__glow">
                            <div v-if="lookTab === 'mine' && savedStyles.length" class="tm-ad-studio__looks">
                                <div v-for="item in savedStyles" :key="item.id" class="tm-ad-studio__look" :class="{ 'is-on': isApplied(item.spec) }">
                                    <button type="button" class="tm-ad-studio__look-art" :aria-label="item.name" :aria-pressed="isApplied(item.spec)" @click="applyTemplate(item.spec)">
                                        <BannerCanvas :spec="item.thumb" />
                                    </button>
                                    <span class="tm-ad-studio__look-action"><IconButton icon="close" :label="t('cms.marketing.templates.drop')" @click="dropTemplate(item)" /></span>
                                    <span class="tm-ad-studio__look-name">{{ item.name }}</span>
                                </div>
                            </div>
                            <div v-else class="tm-ad-studio__looks">
                                <button
                                    v-for="thumb in thumbs" :key="thumb.style"
                                    type="button"
                                    class="tm-ad-studio__look"
                                    :class="{ 'is-on': selection.style === thumb.style }"
                                    :aria-pressed="selection.style === thumb.style"
                                    @click="setStyle(thumb.style)"
                                >
                                    <span class="tm-ad-studio__look-art"><BannerCanvas :spec="thumb.spec" /></span>
                                    <span class="tm-ad-studio__look-name">{{ t(`cms.marketing.styles.${thumb.style}`) }}</span>
                                </button>
                                <template v-if="busy === 'templates'">
                                    <span v-for="n in 4" :key="`ghost-${n}`" class="tm-ad-studio__look is-ghost" :style="{ '--delay': `${n * 120}ms` }"><span class="tm-ad-studio__look-art" /></span>
                                </template>
                                <template v-else>
                                    <div v-for="(item, index) in drafts" :key="`${templateGeneration}-${index}`" class="tm-ad-studio__look" :class="{ 'is-on': isApplied(item.template) }">
                                        <button type="button" class="tm-ad-studio__look-art" :aria-label="item.template.name" :aria-pressed="isApplied(item.template)" @click="applyTemplate(item.template)">
                                            <BannerCanvas :spec="item.spec" />
                                        </button>
                                        <span class="tm-ad-studio__look-action">
                                            <IconButton
                                                :icon="isSaved(item.template) ? 'check' : 'plus'"
                                                :label="isSaved(item.template) ? t('cms.marketing.templates.saved') : t('cms.marketing.templates.keep')"
                                                :disabled="isSaved(item.template)"
                                                @click="keepTemplate(item.template)"
                                            />
                                        </span>
                                        <span class="tm-ad-studio__look-name">{{ item.template.name }}</span>
                                    </div>
                                </template>
                            </div>
                        </AiGlow>
                    </section>

                    <section class="tm-ad-studio__step">
                        <header class="tm-ad-studio__step-head"><h3><span class="tm-ad-studio__step-number">3</span>{{ t('cms.marketing.studio.steps.photo') }}</h3></header>
                        <div class="tm-ad-studio__swatches">
                            <button
                                v-for="item in selection.backgrounds" :key="item.url"
                                type="button"
                                class="tm-ad-studio__swatch"
                                :class="{ 'is-on': design.backdrop === 'photo' && selection.background?.url === item.url }"
                                :aria-pressed="design.backdrop === 'photo' && selection.background?.url === item.url"
                                @click="useBackground(item.url)"
                            >
                                <span class="tm-ad-studio__swatch-art" :style="{ backgroundImage: `url(${item.url})` }" />
                                <span class="tm-ad-studio__swatch-name">{{ item.model ? t('cms.marketing.backdrops.ai') : t('cms.marketing.backdrops.photo') }}</span>
                            </button>
                            <Tooltip
                                v-for="file in libraryPhotos" v-slot="{ tipId }" :key="file.url"
                                :text="file.title" :disabled="!file.title" class="tm-ad-studio__swatch-tip"
                            >
                                <button
                                    type="button"
                                    class="tm-ad-studio__swatch"
                                    :class="{ 'is-on': design.backdrop === 'photo' && selection.background?.url === file.url }"
                                    :aria-describedby="tipId"
                                    @click="useBackground(file.url)"
                                >
                                    <span class="tm-ad-studio__swatch-art" :style="{ backgroundImage: `url(${file.url})` }" />
                                    <span class="tm-ad-studio__swatch-name">{{ t('cms.marketing.backdrops.library') }}</span>
                                </button>
                            </Tooltip>
                            <AiGlow :active="busy === 'paint'" class="tm-ad-studio__swatch-glow">
                                <Tooltip v-slot="{ tipId }" :text="t('cms.marketing.aiOff')" :disabled="selection.ai" class="tm-ad-studio__swatch-tip">
                                    <button type="button" class="tm-ad-studio__swatch is-action" :disabled="!selection.ai || Boolean(busy)" :aria-describedby="tipId" @click="paint">
                                        <span class="tm-ad-studio__swatch-art">
                                            <span class="tm-ad-studio__app-icon" aria-hidden="true">
                                                <svg viewBox="0 0 24 24"><path d="M12 2c.6 4.6 2.4 7.4 7 8-4.6.6-6.4 3.4-7 8-.6-4.6-2.4-7.4-7-8 4.6-.6 6.4-3.4 7-8Z" /></svg>
                                            </span>
                                        </span>
                                        <span class="tm-ad-studio__swatch-name">{{ t('cms.marketing.studio.steps.newPhoto') }}</span>
                                    </button>
                                </Tooltip>
                            </AiGlow>
                            <button type="button" class="tm-ad-studio__swatch is-action" :disabled="Boolean(busy)" @click="pickBackground">
                                <span class="tm-ad-studio__swatch-art"><span class="tm-ad-studio__glyph"><Icon name="folder" :size="18" /></span></span>
                                <span class="tm-ad-studio__swatch-name">{{ t('cms.marketing.pick') }}</span>
                            </button>
                        </div>
                        <p v-if="imageBlocked" class="tm-ad-studio__group-foot is-warn">{{ imageBlocked }}</p>
                        <div v-if="design.backdrop === 'photo' && selection.background" class="tm-ad-studio__card">
                            <label class="tm-ad-studio__row is-slider">
                                <span class="tm-ad-studio__row-line">
                                    <span>{{ t('cms.marketing.tune.dim') }}</span>
                                    <em>{{ design.dim }}%</em>
                                </span>
                                <input type="range" min="0" max="90" step="5" :value="design.dim" :style="{ '--fill': `${design.dim / 90 * 100}%` }" @input="tune({ dim: Number(($event.target as HTMLInputElement).value) })">
                            </label>
                            <label class="tm-ad-studio__row is-slider">
                                <span class="tm-ad-studio__row-line">
                                    <span>{{ t('cms.marketing.tune.focus') }}</span>
                                    <em>{{ design.focus }}%</em>
                                </span>
                                <input type="range" min="0" max="100" step="5" :value="design.focus" :style="{ '--fill': `${design.focus}%` }" @input="tune({ focus: Number(($event.target as HTMLInputElement).value) })">
                            </label>
                        </div>
                    </section>

                    <section class="tm-ad-studio__step">
                        <header class="tm-ad-studio__step-head">
                            <h3><span class="tm-ad-studio__step-number">4</span>{{ t('cms.marketing.studio.steps.hotels') }}</h3>
                            <div class="tm-ad-studio__steps is-pair is-sliding" :style="segment(design.price === 'total' ? 0 : 1, 2)">
                                <button type="button" :class="{ 'is-on': design.price === 'total' }" :aria-pressed="design.price === 'total'" @click="tune({ price: 'total' })">{{ t('cms.marketing.tune.total') }}</button>
                                <button type="button" :class="{ 'is-on': design.price === 'person' }" :aria-pressed="design.price === 'person'" @click="tune({ price: 'person' })">{{ t('cms.marketing.tune.person') }}</button>
                            </div>
                        </header>

                        <div class="tm-ad-studio__card">
                            <div class="tm-ad-studio__row is-picker">
                                <span>{{ t('cms.marketing.sections.mode') }}</span>
                                <SelectMenu :model-value="design.hotel" :options="hotelOptions" align="right" class="tm-ad-studio__picker" @update:model-value="tune({ hotel: String($event) })" />
                            </div>
                            <div class="tm-ad-studio__row is-control">
                                <span>{{ t('cms.marketing.tune.rows') }}</span>
                                <div class="tm-ad-studio__steps is-sliding" :style="segment(design.rows - 1, 6)">
                                    <button
                                        v-for="n in 6" :key="n" type="button"
                                        :class="{ 'is-on': design.rows === n }"
                                        :aria-pressed="design.rows === n"
                                        @click="tune({ rows: n })"
                                    >{{ n }}</button>
                                </div>
                            </div>
                        </div>

                        <details v-if="selection.intake" class="tm-ad-studio__source">
                            <summary>
                                <Icon :name="selection.intake.via === 'telegram' ? 'telegram' : 'doc'" :size="14" />
                                <span>{{ t('cms.marketing.intake.source', { operator: selection.intake.report.operator || selection.intake.origin || t('cms.marketing.intake.someOperator') }) }}</span>
                            </summary>
                            <pre>{{ selection.intake.text }}</pre>
                        </details>


                        <ol class="tm-ad-studio__tours">
                            <li v-for="(tour, index) in selection.tours" :key="tour.offer_id" class="tm-ad-studio__tour" :class="[tour.check_state ? `is-${tour.check_state}` : undefined, { 'is-hidden': index >= design.rows }]">
                                <div class="tm-ad-studio__tour-main">
                                    <strong class="tm-ad-studio__tour-name">
                                        {{ hotelOf(tour) }}
                                        <Tooltip v-if="tour.source === 'post'" :text="t('cms.marketing.intake.postTip')" class="tm-ad-studio__tag">{{ t('cms.marketing.intake.postTag') }}</Tooltip>
                                        <Tooltip v-else-if="tour.source === 'own'" :text="t('cms.marketing.own.tip')" class="tm-ad-studio__tag is-own">{{ t('cms.marketing.own.tag') }}</Tooltip>
                                    </strong>
                                    <span class="tm-ad-studio__tour-meta">
                                        {{ day(tour.check_in) }} · {{ t('search.nights', tour.nights) }}<template v-if="tour.supplier_name"> · {{ tour.supplier_name }}</template>
                                    </span>
                                    <span v-if="tour.check_state" class="tm-ad-studio__check" :class="`is-${tour.check_state}`">
                                        {{ t(`cms.marketing.checks.${tour.check_state}`, { price: tour.check_was ? priceOf(tour, tour.check_was) : '' }) }}
                                    </span>
                                </div>
                                <span class="tm-ad-studio__tour-price">{{ priceOf(tour) }}</span>
                                <div class="tm-ad-studio__tour-actions">
                                    <IconButton icon="chevron-up" :label="t('cms.marketing.up')" :disabled="index === 0 || Boolean(busy)" @click="move(tour, -1)" />
                                    <IconButton icon="chevron" :label="t('cms.marketing.down')" :disabled="index === selection.tours.length - 1 || Boolean(busy)" @click="move(tour, 1)" />
                                    <IconButton v-if="editable(tour)" icon="pencil" :label="t('cms.marketing.own.edit')" :disabled="Boolean(busy)" @click="editLine(tour)" />
                                    <IconButton icon="close" :label="t('cms.marketing.remove')" :disabled="Boolean(busy)" @click="remove(tour)" />
                                </div>
                                <ul v-if="tour.legs?.length" class="tm-ad-studio__legs">
                                    <li v-for="leg in tour.legs" :key="leg.place">{{ leg.place }}<template v-if="leg.nights"> · {{ t('search.nights', leg.nights) }}</template><template v-if="leg.hotel"> · {{ leg.hotel }}</template></li>
                                </ul>
                                <form v-if="editing === tour.offer_id" class="tm-ad-studio__line-form" @submit.prevent="saveLine">
                                    <LineFields :form="lineForm" :error="lineError" :busy="busy === 'order'" @cancel="editing = null" />
                                </form>
                            </li>
                        </ol>

                        <form v-if="editing === 'new'" class="tm-ad-studio__line-form is-new" @submit.prevent="saveLine">
                            <LineFields :form="lineForm" :error="lineError" :busy="busy === 'order'" @cancel="editing = null" />
                        </form>
                        <Button v-else-if="selection.tours.length < 6" size="sm" variant="tinted" icon="plus" class="tm-ad-studio__add-line" :disabled="Boolean(busy)" @click="addLine">{{ t('cms.marketing.own.add') }}</Button>

                        <span class="tm-ad-studio__label">{{ t('cms.marketing.own.includes') }}</span>
                        <div class="tm-ad-studio__managers">
                            <button
                                v-for="key in includeKeys" :key="key"
                                type="button"
                                class="tm-ad-studio__chip"
                                :class="{ 'is-on': selection.includes?.includes(key) }"
                                :aria-pressed="selection.includes?.includes(key)"
                                @click="toggleInclude(key)"
                            >
                                <Icon v-if="selection.includes?.includes(key)" name="check" :size="13" />
                                {{ t(`marketing.includes.${key}`) }}
                            </button>
                        </div>
                    </section>

                    <section class="tm-ad-studio__card">
                        <button
                            type="button" class="tm-ad-studio__row is-disclosure"
                            :class="{ 'is-open': tuneOpen }"
                            :aria-expanded="tuneOpen"
                            aria-controls="tm-ad-tune"
                            @click="tuneOpen = !tuneOpen"
                        >
                            <span>{{ t('cms.marketing.sections.tune') }}</span>
                            <Icon name="chevron" :size="14" :stroke="2.4" class="tm-ad-studio__row-chevron" />
                        </button>
                        <div id="tm-ad-tune" class="tm-ad-studio__collapse" :class="{ 'is-open': tuneOpen }" :inert="!tuneOpen">
                            <div class="tm-ad-studio__collapse-inner">
                                <label v-for="key in switches" :key="key" class="tm-ad-studio__row is-toggle">
                                    <span>{{ t(`cms.marketing.tune.${key}`) }}</span>
                                    <input type="checkbox" role="switch" :checked="design[key]" @change="tune({ [key]: ($event.target as HTMLInputElement).checked })">
                                    <span class="tm-ad-studio__switch-track" aria-hidden="true" />
                                </label>
                            </div>
                        </div>
                    </section>
                </aside>
            </div>

            <PublishSheet
                v-model="publishOpen"
                :title="selection.title"
                :channel="settings?.telegram.channel || ''"
                :connected="Boolean(settings?.telegram.connected)"
                :video-ready="videoReady"
                :video-label="t('cms.marketing.studio.publish.videoFile', { format: RATIOS[format] })"
                :link="link"
                :history="publishedList"
                :formats="formatItems"
                :busy="busy === 'publish' || busy === 'download' || busy === 'video'"
                @confirm="publishPlan"
                @copy="copy"
            />

            <MarketingSettings v-model="settingsOpen" :settings="settings" :tab="settingsTab" @saved="setSettings" />
        </template>
    </div>
</template>

<script setup lang="ts">
import EditorSkeleton from '~/modules/content/components/editorSkeleton/EditorSkeleton.vue'
import Tabs from '~/shared/components/tabs/Tabs.vue'
import SelectMenu from '~/shared/components/selectMenu/SelectMenu.vue'
import Tooltip from '~/shared/components/tooltip/Tooltip.vue'
import BannerCanvas from '~/modules/marketing/components/bannerCanvas/BannerCanvas.vue'
import AiGlow from '~/modules/marketing/components/aiGlow/AiGlow.vue'
import AiProgress from '~/modules/marketing/components/aiProgress/AiProgress.vue'
import CopyAngles from '~/modules/marketing/components/copyAngles/CopyAngles.vue'
import StudioRail from '~/modules/marketing/components/studioRail/StudioRail.vue'
import PublishSheet from '~/modules/marketing/components/publishSheet/PublishSheet.vue'
import TelegramPreview from '~/modules/marketing/components/telegramPreview/TelegramPreview.vue'
import VideoStage from '~/modules/marketing/components/videoStage/VideoStage.vue'
import LineFields from '~/modules/marketing/components/lineFields/LineFields.vue'
import MarketingSettings from '~/modules/marketing/components/marketingSettings/MarketingSettings.vue'
import type { AdFormat, IPublishPlan } from '~/modules/marketing/contracts/marketing'
import { useSelection } from './Selection.hooks'

const { t, locale } = useI18n()

const {
    selection, settings, status, channel, format, language, busy, generation, imageBlocked, title, design, draft, hashtags,
    specs, motionSpec, thumbs, drafts, savedStyles, templateGeneration, templateSteps, post, buttons, link, telegramImage, variants, settingsOpen, settingsTab,
    videoProgress, videoReady, videoFacts, moodItems, setMood, downloadVideo, publishVideo, publishAll,
    editing, lineForm, lineError, editable, editLine, addLine, saveLine, toggleInclude, includeKeys,
    channelItems, formatItems, languageItems, buttonItems, hotelOptions, moreItems, writeSteps, paintSteps, backTo,
    libraryPhotos, withManagers,
    edited, tune, saveTitle, setStyle, move, remove, recheck, write, pick, picking, paint, useBackground, pickBackground,
    applyTemplate, designTemplates, keepTemplate, dropTemplate, isApplied, isSaved,
    restore, onMore, toggleContact, setButtons, downloadOne, downloadAll, publish, copy, openSettings, setSettings, hotelOf, priceOf,
} = useSelection()

const switches = ['caps', 'stars', 'meal', 'party', 'cta'] as const

const RATIOS: Record<AdFormat, string> = { story: '9:16', post: '4:5', square: '1:1' }

const tuneOpen = ref(false)

const zones = ref(true)

const lookTab = ref<'all' | 'mine'>('all')

const publishOpen = ref(false)

const current = computed(() => channelItems.value.find(item => item.value === channel.value) ?? channelItems.value[0]!)

const stageSub = computed(() => {
    if (channel.value === 'instagram') return t('cms.marketing.studio.stage.instagram')
    if (channel.value === 'telegram') return current.value.status ? `${current.value.sub} · ${current.value.status}` : current.value.sub
    if (channel.value === 'video') return videoFacts.value

    return t('cms.marketing.studio.stage.page')
})

const formatIndex = computed(() => Math.max(0, formatItems.value.findIndex(item => item.value === format.value)))

const languageIndex = computed(() => Math.max(0, languageItems.findIndex(item => item.value === language.value)))

const segment = (index: number, count: number) => ({ '--index': index, '--count': count })

const stage = ref<InstanceType<typeof VideoStage> | null>(null)

const renderThen = (action: () => Promise<unknown>) => {
    stage.value?.pause()
    void action()
}

const day = (value: string) => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short' }).format(new Date(value))

const moment = (value: string) => new Intl.DateTimeFormat(locale.value, {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
}).format(new Date(value))

const publishedList = computed(() => (selection.value?.published ?? []).slice(-3).map(item => `${moment(item.at)} · ${item.channel}`))

async function publishPlan(plan: IPublishPlan) {
    stage.value?.pause()

    if (await publishAll(plan)) publishOpen.value = false
}

useSeoMeta({ title: () => selection.value?.title ?? t('cms.marketing.title'), robots: 'noindex, nofollow' })
</script>

<style lang="scss">
@use './_selection.scss';
</style>
