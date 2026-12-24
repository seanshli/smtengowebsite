<template>
  <div class="tt">
    <!-- band 1 (paper): page title, lead, the three persona panels -->
    <section class="tt-tile tt-tile-white tt-head">
      <div class="tt-wrap">
        <header class="tt-masthead">
          <h1 class="tt-title">{{ $t('tutorialTitle') }}</h1>
          <p class="tt-lede">{{ $t('tutorialSubtitle') }}</p>
        </header>

        <div class="tutorial-grid">
          <div v-for="item in tutorials" :key="item.id" class="tutorial-card" @click="handleCardClick(item)">
            <h2 class="tutorial-card-title">{{ (item.title as any)[locale] || item.title['zh'] }}</h2>
            <p class="tutorial-card-desc">{{ (item.description as any)[locale] || item.description['zh'] }}</p>
            <ul v-if="item.steps" class="steps">
              <li v-for="(step, index) in item.steps" :key="index">
                <strong>{{ (step.title as any)[locale] || (step.title as any)['zh'] }}</strong>:
                <span v-html="renderStepContent((step.content as any)[locale] || (step.content as any)['zh'])" @click="handleLinkClick"></span>
              </li>
            </ul>

            <div v-if="item.partners && item.partners.length > 0" class="partners-section">
              <h3 class="partners-title">{{ $t('ourPartners') }}</h3>
              <ul class="partners-list">
                <li v-for="(partner, pIdx) in item.partners" :key="pIdx" class="partner-item">
                  <span class="partner-category">{{ (partner.category as any)[locale] || (partner.category as any)['zh'] }}: </span>
                  <a :href="partner.url" target="_blank" rel="noopener" class="partner-name" @click.stop>
                    {{ (partner.name as any)[locale] || (partner.name as any)['zh'] }}<IconArrow external class="tt-chev" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── 操作指南（依功能模組）(tile 2, parchment) ───
         每個模組帶 id="howto-<模組>"，供 FAQ 與 chatbot 的 /tutorial#howto-xxx 深連結落點。
         內容來自 src/data/howto.json，截圖多數為 enGo 3.2.2（489）實機擷取，庫存管理與通知頁為較新版本重拍。 -->
    <section id="howto" class="tt-tile tt-tile-parchment howto-section">
      <div class="tt-wrap">
        <header class="tt-head-block">
          <h2 class="tt-h2">{{ howtoHeading }}</h2>
          <p class="tt-lead">{{ howtoSubheading }}</p>
        </header>

        <nav class="howto-nav" aria-label="module index">
          <a
            v-for="m in howtoModules"
            :key="'nav-' + m.id"
            class="howto-pill"
            :class="{ active: openHowto === m.id }"
            :href="'#howto-' + m.id"
            :data-howto="m.id"
            @click.prevent="openModule(m.id, 'pill')"
          >
            {{ pick(m.title) }}
          </a>
        </nav>

        <!-- Folded by default: only the header shows until the visitor opens a module.
             Each open is recorded once per page view (GTM event + howto:<id> row) so we can
             see which modules people actually reach for. -->
        <div class="howto-list">
          <section
            v-for="m in howtoModules"
            :key="m.id"
            :id="'howto-' + m.id"
            class="howto-module"
            :class="{ open: openHowto === m.id }"
          >
            <button
              type="button"
              class="howto-module-head"
              :aria-expanded="openHowto === m.id ? 'true' : 'false'"
              :aria-controls="'howto-body-' + m.id"
              :data-howto="m.id"
              @click="toggleModule(m.id)"
            >
              <span class="howto-module-text">
                <span class="howto-module-title">{{ pick(m.title) }}</span>
                <span class="howto-module-summary">{{ pick(m.summary) }}</span>
              </span>
              <span class="howto-module-meta">
                <span class="howto-module-count">{{ m.steps.length }} {{ stepsLabel }}</span>
                <span class="howto-chevron" aria-hidden="true"><IconChevron /></span>
              </span>
            </button>

            <div v-if="openHowto === m.id" :id="'howto-body-' + m.id" class="howto-module-body">
              <ol class="howto-steps">
                <li v-for="(st, i) in m.steps" :key="i" class="howto-step">
                  <h3 class="howto-step-title">{{ pick(st.title) }}</h3>
                  <p class="howto-step-body">{{ pick(st.body) }}</p>
                  <figure v-if="st.image" class="howto-shot" :class="isPhoneShot(st.image) ? 'howto-shot-phone' : 'howto-shot-tablet'">
                    <img :src="st.image" :alt="pick(st.title)" loading="lazy" decoding="async" />
                  </figure>
                </li>
              </ol>

              <ul v-if="m.tips && m.tips.length" class="howto-tips">
                <li v-for="(t, i) in m.tips" :key="'tip-' + i">{{ pick(t) }}</li>
              </ul>

              <p v-if="m.imagesPending" class="howto-pending">{{ pendingLabel }}</p>
            </div>
          </section>
        </div>

        <!-- ─── 商城使用手冊（顧客／商家／加盟店）───
             手冊本體在 Shop repo docs/user-guide，建置後複製到 public/manuals/；
             搜尋索引 src/data/manual-index.json 由 scripts/gen-manual-index.mjs 產生。
             平台端手冊為內部文件，不放官網。 -->
        <div id="manuals" class="manuals">
          <header class="manuals-head">
            <h2 class="tt-h3 manuals-title">{{ manualText('heading') }}</h2>
            <p class="manuals-sub">{{ manualText('sub') }}</p>
          </header>

          <div class="manual-search" role="search">
            <label for="manual-q" class="manual-search-label">{{ manualText('searchLabel') }}</label>
            <input
              id="manual-q"
              v-model="manualQuery"
              type="search"
              class="manual-search-input"
              :placeholder="manualText('placeholder')"
              autocomplete="off"
              @change="recordManualSearch"
            />
          </div>

          <ol v-if="manualQuery.trim()" class="manual-results" aria-live="polite">
            <li v-for="h in manualHits" :key="h.url" class="manual-hit">
              <a :href="h.url" target="_blank" rel="noopener" class="manual-hit-link" @click="recordManualOpen(h.manualId, 'search')">
                <span class="manual-hit-book">{{ pick(h.manualTitle) }}</span>
                <span class="manual-hit-heading">{{ h.heading }}</span>
                <span class="manual-hit-snippet">{{ h.snippet }}</span>
              </a>
            </li>
            <li v-if="!manualHits.length" class="manual-empty">{{ manualText('noHits') }}</li>
          </ol>

          <div class="manual-grid">
            <article v-for="m in manuals" :id="'manual-' + m.id" :key="m.id" class="manual-card">
              <h3 class="manual-card-title">{{ pick(m.title) }}</h3>
              <p class="manual-card-desc">{{ pick(m.audience) }}</p>
              <p v-if="manualMeta(m.docMeta)" class="manual-card-meta">{{ manualMeta(m.docMeta) }}</p>
              <div class="manual-card-links">
                <a :href="m.html" target="_blank" rel="noopener" class="howto-pill" @click="recordManualOpen(m.id, 'html')">{{ manualText('read') }}</a>
                <a :href="m.pdf" target="_blank" rel="noopener" class="howto-pill" @click="recordManualOpen(m.id, 'pdf')">{{ manualText('pdf') }}</a>
              </div>
            </article>
          </div>
          <p v-if="locale !== 'zh'" class="manual-zh-note">{{ manualText('zhOnly') }}</p>
        </div>
      </div>
    </section>

    <!-- anchor target for the 常見問題 links in the header and footer (tile 3, white) -->
    <section id="faq" class="tt-tile tt-tile-white faq-section">
      <div class="tt-wrap">
        <header class="tt-head-block">
          <h2 class="tt-h2">{{ $t('faqTitle') }}</h2>
        </header>

        <!-- Category filter pills -->
        <div class="faq-filters">
          <button
            v-for="cat in faqCategories"
            :key="cat.key"
            type="button"
            class="filter-pill"
            :class="{ active: activeFaqFilter === cat.key }"
            @click="activeFaqFilter = cat.key"
          >
            {{ cat.label }}
          </button>
        </div>

        <!-- Popularity badge -->
        <p class="faq-sort-hint" v-if="false">
          <span class="sort-icon">&#x1F525;</span> {{ faqSortLabel }}
        </p>

        <!-- "全部" shows the 41 questions grouped by category, each group folded
             except the first, so the page reads as ten headings instead of one
             forty-item list (design review 2026-09-22). A category chip shows a flat list. -->
        <div v-if="activeFaqFilter === 'all'" class="faq-groups">
          <section v-for="g in faqGroups" :key="g.key" class="faq-group" :class="{ open: openFaqGroups.has(g.key) }">
            <button type="button" class="faq-group-head" :aria-expanded="openFaqGroups.has(g.key) ? 'true' : 'false'" @click="toggleFaqGroup(g.key)">
              <span class="faq-group-title">{{ g.label }}</span>
              <span class="faq-group-meta"><span class="faq-group-count">{{ g.items.length }}</span><span class="faq-group-chevron" aria-hidden="true"><IconChevron /></span></span>
            </button>
            <div v-if="openFaqGroups.has(g.key)" class="faq-container">
              <div v-for="faq in g.items" :key="faq.id" class="faq-item" :class="{ open: openFaqId === faq.id }" @click="toggleFaq(faq)">
                <div class="faq-header">
                  <h3 class="question">Q: {{ (faq.question as any)[locale] || (faq.question as any)['zh'] }}</h3>
                  <span class="faq-toggle" :class="{ rotated: openFaqId === faq.id }" aria-hidden="true"><IconChevron /></span>
                </div>
                <transition name="faq-expand">
                  <div v-if="openFaqId === faq.id" class="faq-body">
                    <p class="answer" @click="handleLinkClick" v-html="'A: ' + renderStepContent((faq.answer as any)[locale] || (faq.answer as any)['zh'])"></p>
                  </div>
                </transition>
              </div>
            </div>
          </section>
        </div>

        <div v-else class="faq-container">
          <div
            v-for="faq in sortedFaqs"
            :key="faq.id"
            class="faq-item"
            :class="{ open: openFaqId === faq.id }"
            @click="toggleFaq(faq)"
          >
            <div class="faq-header">
              <h3 class="question">Q: {{ (faq.question as any)[locale] || (faq.question as any)['zh'] }}</h3>
              <span class="faq-toggle" :class="{ rotated: openFaqId === faq.id }" aria-hidden="true"><IconChevron /></span>
            </div>
            <transition name="faq-expand">
              <div v-if="openFaqId === faq.id" class="faq-body">
                <p class="answer" @click="handleLinkClick" v-html="'A: ' + renderStepContent((faq.answer as any)[locale] || (faq.answer as any)['zh'])"></p>
                <span class="faq-helpful" v-if="faqClicks[faq.id]">{{ faqClicks[faq.id] }} {{ locale === 'zh' ? '人瀏覽' : locale === 'zhCN' ? '人浏览' : locale === 'ja' ? '回閲覧' : locale === 'fr' ? 'vues' : locale === 'es' ? 'vistas' : 'views' }}</span>
              </div>
            </transition>
          </div>
        </div>
      </div>
    </section>

    <!-- band 4 (dusk ink): video guides -->
    <section class="tt-tile tt-tile-dark video-cta-section">
      <div class="tt-wrap">
        <h2 class="tt-h2">{{ $t('watchTutorials') }}</h2>
        <p class="tt-lead">{{ $t('videoGuideDesc') }}</p>

        <div class="video-grid">
          <a
            v-for="(video, idx) in youtubeVideos"
            :key="idx"
            :href="video.url"
            target="_blank"
            rel="noopener"
            class="video-card"
          >
            <div class="thumbnail-wrapper">
              <img :src="getYoutubeThumbnail(video.url)" :alt="videoTitle(video, locale)" class="thumbnail" loading="lazy" />
              <div class="play-overlay">
                <i class="icon-play"></i>
              </div>
            </div>
            <span class="video-title">{{ videoTitle(video, locale) }}</span>
          </a>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import IconChevron from '@/components/IconChevron.vue'
import IconArrow from '@/components/IconArrow.vue'
import tutorialsData from '@/data/tutorials.json'
import faqsData from '@/data/faqs.json'
import knowledgeBaseData from '@/data/knowledge_base.json'
import howtoData from '@/data/howto.json'
import manualIndex from '@/data/manual-index.json'
import { searchManuals, type ManualEntry } from '@/utils/manualSearch'
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useAnalytics } from '@/utils/analytics'
import { useI18n } from 'vue-i18n'
import { useRouter, useRoute } from 'vue-router'

const tutorials = ref(tutorialsData)
const faqs = ref(faqsData as any[])
import { videoTitle } from '@/utils/videoTitle'
const youtubeVideos = ref(knowledgeBaseData.youtube)

// ── 操作指南（howto.json）
// 缺語系一律落回 zh，與本頁 tutorials／FAQ 的既有做法一致。
const howtoModules = ref((howtoData as any).modules as any[])
const pick = (o: any) => (o ? (o[locale.value] ?? o['zh']) : '')
const HOWTO_TEXT: Record<string, Record<string, string>> = {
  heading: {
    zh: '操作指南', zhCN: '操作指南', en: 'How-to Guides',
    fr: 'Guides pratiques', ja: '操作ガイド', es: 'Guías de uso',
  },
  sub: {
    zh: '依功能模組整理的圖文步驟，截圖取自 enGo 實機畫面，多數擷取自 3.2.2，部分已用較新版本重拍。',
    zhCN: '依功能模块整理的图文步骤，截图取自 enGo 实机画面，多数截取自 3.2.2，部分已用较新版本重拍。',
    en: 'Step-by-step guides by module, with screenshots taken from enGo on a real device, mostly from 3.2.2 and some re-shot on a newer version.',
    fr: 'Guides pas à pas par module, avec des captures réelles d\'enGo, surtout de la 3.2.2 et certaines refaites sur une version plus récente.',
    ja: '機能モジュール別の手順ガイド。スクリーンショットは実機の enGo から取得（多くは 3.2.2、一部は新しいバージョンで撮り直し）。',
    es: 'Guías paso a paso por módulo, con capturas reales de enGo, la mayoría de la 3.2.2 y algunas rehechas en una versión más reciente.',
  },
  steps: { zh: '個步驟', zhCN: '个步骤', en: 'steps', fr: 'étapes', ja: 'ステップ', es: 'pasos' },
  pending: {
    zh: '本模組的示範截圖尚未以現行版本重拍。',
    zhCN: '本模块的示范截图尚未以现行版本重拍。',
    en: 'Screenshots for this module have not yet been re-taken on the current version.',
    fr: 'Les captures de ce module n\'ont pas encore été refaites sur la version actuelle.',
    ja: 'このモジュールのスクリーンショットは現行バージョンで撮り直していません。',
    es: 'Las capturas de este módulo aún no se han rehecho en la versión actual.',
  },
}
const howtoHeading = computed(() => HOWTO_TEXT.heading[locale.value] || HOWTO_TEXT.heading.zh)
const howtoSubheading = computed(() => HOWTO_TEXT.sub[locale.value] || HOWTO_TEXT.sub.zh)
const pendingLabel = computed(() => HOWTO_TEXT.pending[locale.value] || HOWTO_TEXT.pending.zh)
const stepsLabel = computed(() => HOWTO_TEXT.steps[locale.value] || HOWTO_TEXT.steps.zh)
const { trackEvent } = useAnalytics()
const { locale } = useI18n()
const router = useRouter()
const route = useRoute()

// ── 操作指南 accordion ─────────────────────────────────────────────
// One module open at a time. Opening is what we measure: `via` says whether it
// came from the pill row, the module header, or a deep link (FAQ / chatbot /
// KB-001 §9.2.1). Each module is recorded once per page view.
const openHowto = ref<string | null>(null)
const recordedHowto = new Set<string>()
const recordHowtoOpen = (id: string, via: 'pill' | 'header' | 'link') => {
  if (recordedHowto.has(id)) return
  recordedHowto.add(id)
  trackEvent('howto_open', { module: id, via, locale: locale.value })
  fetch('/api/chatbot-query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyword: 'howto:' + id, locale: locale.value, matchFound: true }),
  }).catch(() => { /* analytics must never break the page */ })
}
const openModule = async (id: string, via: 'pill' | 'header' | 'link') => {
  if (!howtoModules.value.some((m) => m.id === id)) return
  openHowto.value = id
  recordHowtoOpen(id, via)
  await nextTick()
  document.getElementById('howto-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
const toggleModule = (id: string) => {
  if (openHowto.value === id) { openHowto.value = null; return }
  openHowto.value = id
  recordHowtoOpen(id, 'header')
}
const openFromHash = (hash: string | undefined) => {
  const m = /^#howto-([a-z]+)$/.exec(hash || '')
  if (m) openModule(m[1], 'link')
}
watch(() => route.hash, (h) => openFromHash(h))
onMounted(() => openFromHash(route.hash || window.location.hash))

// ── 商城使用手冊：卡片 + 全文搜尋（標題與內文，結果連到手冊錨點）
const manuals = (manualIndex as any).manuals as (ManualEntry & { audience: Record<string, string>; pdf: string; docMeta: string | null })[]
const manualQuery = ref('')
const manualHits = computed(() => searchManuals(manuals, manualQuery.value))
const MANUAL_TEXT: Record<string, Record<string, string>> = {
  heading: { zh: '商城使用手冊', zhCN: '商城使用手册', en: 'Shop user manuals', fr: 'Manuels de la boutique', ja: 'ストア利用マニュアル', es: 'Manuales de la tienda' },
  sub: {
    zh: 'enGo 安購商城的完整操作說明，分為顧客、商家與加盟店三本，可線上閱讀或下載 PDF。',
    zhCN: 'enGo 安购商城的完整操作说明，分为顾客、商家与加盟店三本，可在线阅读或下载 PDF。',
    en: 'Complete guides to enGo Shop for customers, merchants and franchise stores. Read online or download the PDF.',
    fr: 'Guides complets de enGo Shop pour les clients, les commerçants et les franchisés, en ligne ou en PDF.',
    ja: 'enGo Shop の操作説明。顧客・店舗・フランチャイズ店の 3 冊をオンラインまたは PDF で。',
    es: 'Guías completas de enGo Shop para clientes, comercios y franquicias, en línea o en PDF.',
  },
  searchLabel: { zh: '搜尋手冊', zhCN: '搜索手册', en: 'Search the manuals', fr: 'Rechercher dans les manuels', ja: 'マニュアルを検索', es: 'Buscar en los manuales' },
  placeholder: { zh: '例如：到貨通知、繼續付款、加盟店撥款', zhCN: '例如：到货通知、继续付款、加盟店拨款', en: 'e.g. 到貨通知, 退款, 加盟店', fr: 'ex. 到貨通知, 退款', ja: '例：到貨通知、退款', es: 'p. ej. 到貨通知, 退款' },
  noHits: { zh: '找不到相關章節，請換個說法或直接開啟手冊。', zhCN: '找不到相关章节，请换个说法或直接打开手册。', en: 'No matching section. Try other words or open a manual.', fr: 'Aucune section trouvée. Essayez d\'autres mots.', ja: '該当する章がありません。別の言葉でお試しください。', es: 'No hay secciones que coincidan. Pruebe otras palabras.' },
  read: { zh: '線上閱讀', zhCN: '在线阅读', en: 'Read online', fr: 'Lire en ligne', ja: 'オンラインで読む', es: 'Leer en línea' },
  pdf: { zh: '下載 PDF', zhCN: '下载 PDF', en: 'Download PDF', fr: 'Télécharger le PDF', ja: 'PDF をダウンロード', es: 'Descargar PDF' },
  zhOnly: {
    zh: '',
    zhCN: '手册目前为繁体中文版。',
    en: 'The manuals are currently in Traditional Chinese only.',
    fr: 'Les manuels sont pour l\'instant en chinois traditionnel uniquement.',
    ja: 'マニュアルは現在、繁体字中国語のみです。',
    es: 'Por ahora, los manuales solo están en chino tradicional.',
  },
}
const manualText = (k: string) => MANUAL_TEXT[k][locale.value] ?? MANUAL_TEXT[k].zh
// The manual's own document name (docMeta) is Chinese; show only version and month, in the visitor's language.
const manualMeta = (meta?: string | null): string => {
  const m = /v(\d+\.\d+) · (\d{4}) 年 (\d{1,2}) 月/.exec(meta ?? '')
  if (!m) return ''
  const [, v, y, mo] = m
  if (locale.value === 'zh' || locale.value === 'zhCN') return `v${v} · ${y} 年 ${mo} 月`
  const tag = ({ ja: 'ja-JP', fr: 'fr-FR', es: 'es-ES' } as Record<string, string>)[locale.value] ?? 'en-US'
  return `v${v} · ${new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(tag, { year: 'numeric', month: 'long' })}`
}
const recordManualOpen = (id: string, via: 'html' | 'pdf' | 'search') => {
  trackEvent('manual_open', { manual: id, via, locale: locale.value })
}
// One row per committed search (change = Enter/blur), same table as the chatbot.
const recordManualSearch = () => {
  const q = manualQuery.value.trim().slice(0, 100)
  if (!q) return
  trackEvent('manual_search', { query: q, hits: manualHits.value.length })
  fetch('/api/chatbot-query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyword: 'manual:' + q, locale: locale.value, matchFound: manualHits.value.length > 0 }),
  }).catch(() => { /* analytics must never break the page */ })
}

// --- Dynamic FAQ ---
const openFaqId = ref<number | null>(null)
const activeFaqFilter = ref('all')

// Load click counts from localStorage (persists across sessions)
const STORAGE_KEY = 'engo_faq_clicks'
const faqClicks = ref<Record<number, number>>((() => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch { return {} }
})())

const saveClicks = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(faqClicks.value)) } catch { /* localStorage unavailable (private mode) */ }
}

const toggleFaq = (faq: any) => {
  if (openFaqId.value === faq.id) {
    openFaqId.value = null
  } else {
    openFaqId.value = faq.id
    // Track the click
    faqClicks.value[faq.id] = (faqClicks.value[faq.id] || 0) + 1
    saveClicks()
    trackEvent('faq_click', { faq_id: faq.id, question: (faq.question as any)['en'] || '' })
  }
}

// Category filter
const faqCategoryMap: Record<string, Record<string, string>> = {
  all: { zh: '全部', zhCN: '全部', en: 'All', fr: 'Tous', ja: 'すべて', es: 'Todos' },
  setup: { zh: '安裝設定', zhCN: '安装设定', en: 'Setup', fr: 'Installation', ja: 'セットアップ', es: 'Instalación' },
  features: { zh: '功能', zhCN: '功能', en: 'Features', fr: 'Fonctionnalités', ja: '機能', es: 'Funciones' },
  products: { zh: '產品', zhCN: '产品', en: 'Products', fr: 'Produits', ja: '製品', es: 'Productos' },
  services: { zh: '服務', zhCN: '服务', en: 'Services', fr: 'Services', ja: 'サービス', es: 'Servicios' },
  safety: { zh: '安全', zhCN: '安全', en: 'Safety', fr: 'Sécurité', ja: '安全', es: 'Seguridad' },
  energy: { zh: '節能', zhCN: '节能', en: 'Energy', fr: 'Énergie', ja: '省エネ', es: 'Energía' },
  maintenance: { zh: '維護', zhCN: '维护', en: 'Maintenance', fr: 'Entretien', ja: 'メンテナンス', es: 'Mantenimiento' },
  warranty: { zh: '保固', zhCN: '保固', en: 'Warranty', fr: 'Garantie', ja: '保証', es: 'Garantía' },
  // 這兩個分類 faqs.json 早就在用，但一直沒有對照，導致它們的篩選鈕不會出現
  // （只能在「全部」看到）。2026-09-22 補上。
  tutorials: { zh: '教學', zhCN: '教学', en: 'Tutorials', fr: 'Tutoriels', ja: 'チュートリアル', es: 'Tutoriales' },
  compatibility: { zh: '相容性', zhCN: '兼容性', en: 'Compatibility', fr: 'Compatibilité', ja: '互換性', es: 'Compatibilidad' },
}

const faqCategories = computed(() => {
  const usedCats = new Set(faqs.value.map((f: any) => f.category).filter(Boolean))
  const cats = [{ key: 'all', label: faqCategoryMap['all'][locale.value] || 'All' }]
  for (const key of Object.keys(faqCategoryMap)) {
    if (key !== 'all' && usedCats.has(key)) {
      cats.push({ key, label: faqCategoryMap[key][locale.value] || key })
    }
  }
  return cats
})

// Grouped view for "all": category order follows faqCategoryMap, items sorted by
// popularity inside each group. First group open by default; the rest fold.
const openFaqGroups = ref<Set<string>>(new Set())
const faqGroups = computed(() => {
  const byClicks = (a: any, b: any) => (faqClicks.value[b.id] || 0) - (faqClicks.value[a.id] || 0)
  return Object.keys(faqCategoryMap)
    .filter((k) => k !== 'all')
    .map((key) => ({ key, label: faqCategoryMap[key][locale.value] || key, items: faqs.value.filter((f: any) => f.category === key).sort(byClicks) }))
    .filter((g) => g.items.length)
})
watch(faqGroups, (groups) => { if (!openFaqGroups.value.size && groups.length) openFaqGroups.value = new Set([groups[0].key]) }, { immediate: true })
const toggleFaqGroup = (key: string) => {
  const next = new Set(openFaqGroups.value)
  if (next.has(key)) next.delete(key); else next.add(key)
  openFaqGroups.value = next
  trackEvent('faq_group_toggle', { category: key, open: next.has(key) })
}

// Sorted by popularity (click count) when showing "all"
const sortedFaqs = computed(() => {
  let filtered = faqs.value
  if (activeFaqFilter.value !== 'all') {
    filtered = filtered.filter((f: any) => f.category === activeFaqFilter.value)
  }
  // Sort by clicks desc (most popular first)
  return [...filtered].sort((a: any, b: any) => {
    return (faqClicks.value[b.id] || 0) - (faqClicks.value[a.id] || 0)
  })
})

const faqSortLabel = computed(() => {
  const labels: Record<string, string> = {
    zh: '依熱門程度排序',
    zhCN: '按热门程度排序',
    en: 'Sorted by popularity',
    fr: 'Trié par popularité',
    ja: '人気順',
    es: 'Ordenado por popularidad'
  }
  return labels[locale.value] || labels.en
})

// Phone captures (800x1731) sit in a phone body, the 2000x1200 tablet captures in a tablet body.
const isPhoneShot = (src: string) => /\/devicedata\/|\/04-device-page\./.test(src)

const handleCardClick = (item: any) => {
  trackEvent('tutorial_card_click', { tutorial_id: item.id, title: item.title['en'] })
}

const getYoutubeThumbnail = (url: string) => {
  let videoId = ''
  if (url.includes('v=')) {
    videoId = url.split('v=')[1].split('&')[0]
  } else if (url.includes('shorts/')) {
    videoId = url.split('shorts/')[1].split('?')[0]
  }
  return `https://i3.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

const renderStepContent = (text: string) => {
  if (!text) return ''
  // Markdown links only — nothing else is allowed through. Internal paths stay in-app
  // via handleLinkClick; external URLs (YouTube, partner sites) open in a new tab.
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m: string, label: string, href: string) =>
      /^https?:\/\//.test(href)
        ? `<a href="${href}" class="step-link" target="_blank" rel="noopener">${label}</a>`
        : `<a href="${href}" class="step-link">${label}</a>`
    )
}

const handleLinkClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  // A click on any link inside an FAQ body must not toggle the accordion.
  if (target.tagName === 'A') e.stopPropagation()
  if (target.tagName === 'A' && target.getAttribute('href')?.startsWith('/')) {
    e.preventDefault()
    e.stopPropagation()
    const href = target.getAttribute('href')!
    // Keep the #fragment: /tutorial#howto-device must land on (and open) that module.
    const [pathAndQuery, fragment] = href.split('#')
    const [path, query] = pathAndQuery.split('?')
    const queryObj: any = {}
    if (query) {
      query.split('&').forEach(q => {
        const [k, v] = q.split('=')
        queryObj[k] = v
      })
    }
    router.push({ path, query: queryObj, ...(fragment ? { hash: '#' + fragment } : {}) })
  }
}

// --- FAQPage JSON-LD Structured Data ---
let jsonLdScript: HTMLScriptElement | null = null

const injectFaqJsonLd = () => {
  // Use English FAQ data for search engines (default language)
  const faqItems = (faqsData as any[]).map(faq => ({
    '@type': 'Question',
    'name': faq.question['en'] || faq.question['zh'],
    'acceptedAnswer': {
      '@type': 'Answer',
      'text': faq.answer['en'] || faq.answer['zh']
    }
  }))

  const jsonLdData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': faqItems
  }

  // Create and inject script element
  jsonLdScript = document.createElement('script')
  jsonLdScript.type = 'application/ld+json'
  jsonLdScript.textContent = JSON.stringify(jsonLdData)
  document.head.appendChild(jsonLdScript)
}

const removeFaqJsonLd = () => {
  if (jsonLdScript && jsonLdScript.parentNode) {
    jsonLdScript.parentNode.removeChild(jsonLdScript)
    jsonLdScript = null
  }
}

onMounted(() => {
  injectFaqJsonLd()
})

onUnmounted(() => {
  removeFaqJsonLd()
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables'; // $product-shadow for the device frames
@import '../css/utils/world';

// Building world (DESIGN.md): terrazzo paper and band, left-aligned on the world grid, hairline rows
// instead of grey cards, neutral chips with a dusk-ink selected state, one dusk-ink band.
.tt { background: $w-paper; color: $w-ink; }
.tt a:focus-visible, .tt button:focus-visible, .tt .tutorial-card:focus-visible, .tt input:focus-visible { @include w-focus; }
.tt-tile-dark a:focus-visible, .tt-tile-dark button:focus-visible { @include w-focus(true); }
.tt-wrap { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding-inline: var(--w-gutter); }
.tt-tile { padding: clamp(56px, 8vw, 104px) 0; }
.tt-tile-white { background: $w-paper; color: $w-ink; }
.tt-tile-parchment { background: $w-band; color: $w-ink; }
.tt-tile-dark { background: $w-dark; color: $w-paper; .tt-h2 { color: $w-paper; } .tt-lead { color: rgba($w-paper, .86); } }
.tt-chev { margin-left: .3em; font-size: .85em; }

// ─── type ─────────────────────────────────────────────────────────────────
.tt-head { padding-top: clamp(104px, 11vw, 136px); }
.tt-masthead { margin-bottom: clamp(32px, 4.5vw, 56px); max-width: 44em; }
.tt-title { margin: 0; color: $w-ink; font-size: var(--fs-h1); font-weight: 600; line-height: 1.16; letter-spacing: -.02em; text-wrap: balance; }
.tt-lede { margin: 16px 0 0; max-width: 40em; color: $w-muted; font-size: clamp(1rem, 1.25vw, 1.15rem); line-height: 1.75; }
.tt-h2 { margin: 0; color: inherit; font-size: var(--fs-h2); font-weight: 600; line-height: 1.2; letter-spacing: -.02em; }
.tt-lead { margin: 14px 0 0; max-width: 40em; color: $w-muted; font-size: clamp(1rem, 1.25vw, 1.15rem); line-height: 1.75; }
.tt-head-block { margin-bottom: clamp(28px, 4vw, 44px); }

:deep(.step-link) {
  color: $w-action-hover; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; cursor: pointer;
  &:hover { text-decoration-thickness: 2px; }
}

// ─── persona panels: white on paper, hairline edge, no shadow ─────────────
.tutorial-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; align-items: start;
  // three personas, three weights: the owner panel leads (design review 2026-09-22)
  @media (min-width: 1069px) { grid-template-columns: 1.35fr 1fr 1fr; }
  @media (max-width: 1068px) { grid-template-columns: 1fr 1fr; .tutorial-card:first-child { grid-column: 1 / -1; } }
  @media (max-width: 640px) { grid-template-columns: 1fr; }
}
.tutorial-card { background: $w-white; border: 1px solid $w-edge; border-radius: 16px; padding: clamp(22px, 2.6vw, 32px); cursor: pointer; }
.tutorial-card-title { margin: 0 0 8px; color: $w-ink; font-size: var(--fs-h3); font-weight: 600; line-height: 1.25; letter-spacing: -.02em; }
.tutorial-card-desc { margin: 0 0 16px; color: $w-muted; font-size: 1rem; line-height: 1.7; }
.steps {
  list-style: none; padding: 0; margin: 0;
  li { padding: 12px 0; border-top: 1px solid $w-rule; color: $w-ink; font-size: 1rem; line-height: 1.7; strong { font-weight: 700; } }
}
.partners-section { margin-top: 20px; padding-top: 18px; border-top: 1px solid $w-rule; }
.partners-title { margin: 0 0 8px; color: $w-ink; font-size: 1.05rem; font-weight: 700; }
.partners-list {
  list-style: none; padding: 0; margin: 0;
  .partner-item { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; padding: 6px 0; font-size: 1rem; line-height: 1.6; }
  .partner-category { color: $w-muted; white-space: nowrap; }
  .partner-name { display: inline-flex; align-items: center; color: $w-action-hover; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; word-break: break-word; }
}

// ─── chips: neutral outline, dusk-ink when selected ──────────────────
@mixin w-chip {
  display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: 999px;
  border: 1px solid $w-edge; background: $w-white; color: $w-ink; font: inherit; font-size: 1rem; text-decoration: none; cursor: pointer;
  transition: background .2s ease, border-color .2s ease, color .2s ease;
  &:hover { border-color: $w-dark; }
  &.active { background: $w-dark; border-color: $w-dark; color: $w-paper; font-weight: 700; }
}

// phones: one swipeable row of chips instead of a 17-line stack
@media (max-width: 640px) {
  .howto-nav, .faq-filters {
    flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain;
    margin-inline: calc(-1 * clamp(20px, 6vw, 96px)); padding: 2px clamp(20px, 6vw, 96px);
    &::-webkit-scrollbar { display: none; }
  }
  .howto-pill, .filter-pill { flex: none; white-space: nowrap; }
}

// ─── 操作指南 ─────────────────────────────────────────────────────────────
.howto-nav { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: clamp(28px, 4vw, 48px); }
.howto-pill { @include w-chip; }
.howto-list { max-width: 920px; }
/* 商城使用手冊 (inside the 操作指南 band) */
.manuals { max-width: 920px; margin: clamp(48px, 6vw, 72px) 0 0; scroll-margin-top: 96px; }
.manuals-head { margin-bottom: 20px; }
.manuals-title { margin: 0 0 8px; color: $w-ink; font-size: var(--fs-h3); font-weight: 600; letter-spacing: -.02em; }
.manuals-sub { margin: 0; color: $w-muted; font-size: 1rem; line-height: 1.7; }
.manual-search { display: flex; flex-direction: column; gap: 8px; max-width: 640px; margin: 0 0 16px; }
.manual-search-label { color: $w-muted; font-size: .9375rem; }
.manual-search-input {
  width: 100%; min-height: 48px; padding: 0 18px; border: 1px solid $w-edge; border-radius: 999px;
  font: inherit; font-size: 1rem; color: $w-ink; background: $w-white; caret-color: $w-action;
  &::placeholder { color: $w-muted; }
  &:focus { outline: 2px solid $w-action; outline-offset: 2px; }
}
.manual-results { list-style: none; max-width: 760px; margin: 0 0 28px; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.manual-hit-link {
  display: flex; flex-direction: column; gap: 4px; padding: 14px 18px; border-radius: 14px; background: $w-white;
  border: 1px solid $w-edge; text-decoration: none; color: inherit;
  &:hover { border-color: $w-dark; }
}
.manual-hit-book { font-size: .875rem; font-weight: 700; color: $w-dark; }
.manual-hit-heading { font-size: 1.1rem; font-weight: 600; color: $w-ink; }
.manual-hit-snippet { font-size: .9375rem; line-height: 1.6; color: $w-muted; overflow-wrap: anywhere; }
.manual-empty { color: $w-muted; padding: 8px 0; }
.manual-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
.manual-card { display: flex; flex-direction: column; gap: 8px; padding: 22px; border-radius: 16px; background: $w-white; border: 1px solid $w-edge; }
.manual-card-title { margin: 0; color: $w-ink; font-size: 1.2rem; font-weight: 600; }
.manual-card-desc { margin: 0; flex: 1; color: $w-muted; line-height: 1.6; }
.manual-card-meta { margin: 0; color: $w-muted; font-size: .875rem; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.manual-card-links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; .howto-pill { min-height: 44px; } }
.manual-zh-note { color: $w-muted; font-size: .875rem; margin-top: 16px; }

.howto-module { scroll-margin-top: 96px; border-top: 1px solid rgba($w-ink, .18); &:last-of-type { border-bottom: 1px solid rgba($w-ink, .18); } }
.howto-module-head {
  display: flex; align-items: center; justify-content: space-between; gap: 20px;
  width: 100%; padding: 22px 0; background: none; border: 0; text-align: left; cursor: pointer;
  font: inherit; color: inherit;
  &:hover .howto-module-title { text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 1px; }
}
.howto-module-text { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.howto-module-title { color: $w-ink; font-size: var(--fs-h3); font-weight: 600; line-height: 1.25; letter-spacing: -.02em; }
.howto-module-summary { color: $w-muted; font-size: 1rem; line-height: 1.7; }
.howto-module-meta { display: flex; align-items: center; gap: 14px; flex-shrink: 0; color: $w-muted; font-size: .875rem; font-variant-numeric: tabular-nums; }
.howto-chevron { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; border: 1px solid $w-edge; color: $w-ink; font-size: 1rem; transition: transform .25s cubic-bezier(.22, 1, .36, 1), background .2s ease; }
.howto-module.open .howto-chevron { transform: rotate(180deg); background: $w-dark; border-color: $w-dark; color: $w-paper; }
.howto-module-body { padding: 4px 0 40px; animation: howtoIn .32s cubic-bezier(.22, 1, .36, 1); }
@keyframes howtoIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .howto-module-body { animation: none; } .howto-chevron, .howto-pill, .filter-pill { transition: none; } }
.howto-steps { list-style: none; counter-reset: howto; padding: 0; margin: 0; }
.howto-step { counter-increment: howto; margin-bottom: clamp(32px, 5vw, 48px); }
.howto-step-title {
  display: flex; align-items: baseline; gap: 12px; margin: 0 0 6px; color: $w-ink; font-size: 1.2rem; font-weight: 600; letter-spacing: -.01em; line-height: 1.35;
  // the step number carries the sequence a reader follows on the device
  &::before { content: counter(howto); flex: none; display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: $w-dark; color: $w-paper; font-size: .8125rem; font-weight: 700; font-variant-numeric: tabular-nums; transform: translateY(-2px); }
}
.howto-step-body { margin: 0; padding-left: 38px; color: $w-ink; font-size: 1rem; line-height: 1.75; }

// device frames: the product imagery keeps its frame and the one product shadow (DESIGN.md)
@mixin metal-frame($radius, $pad, $glass, $screen-radius) {
  position: relative; border-radius: $radius; padding: $pad;
  background:
    repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 1px, transparent 1px 3px),
    linear-gradient(135deg, #f4f6f8 0%, #c4cad2 16%, #e6e9ed 34%, #adb5bf 52%, #dde1e6 70%, #b6bdc6 86%, #eef1f4 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.95), inset 0 -1px 0 rgba(15,23,32,.28), $product-shadow;
  img { display: block; width: 100%; height: auto; border-radius: $screen-radius; box-shadow: 0 0 0 $glass #0c1219, 0 0 0 ($glass + 1px) rgba(255,255,255,.12); }
}
.howto-shot { margin: 18px 0 0 38px; }
.howto-shot-tablet { @include metal-frame(22px, 12px, 6px, 10px); max-width: 720px; img { aspect-ratio: 2000 / 1200; object-fit: cover; object-position: top; } }
.howto-shot-phone { @include metal-frame(40px, 10px, 5px, 28px); width: min(260px, 70%); img { aspect-ratio: 800 / 1731; } }
.howto-tips { margin: 8px 0 0 38px; padding-left: 20px; color: $w-muted; font-size: 1rem; line-height: 1.7; }
.howto-pending { margin: 12px 0 0 38px; font-size: .875rem; color: $w-muted; }
@media (max-width: 640px) {
  .howto-module-head { padding: 18px 0; gap: 12px; }
  .howto-module-count { display: none; }
  .howto-step-body, .howto-shot, .howto-tips, .howto-pending { margin-left: 0; padding-left: 0; }
  .howto-tips { padding-left: 20px; }
}

// ─── FAQ: hairline rows, no cards ─────────────────────────────────────────
.faq-filters { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: clamp(24px, 3.5vw, 40px); }
.filter-pill { @include w-chip; }
.faq-sort-hint { font-size: .875rem; color: $w-muted; .sort-icon { margin-right: 4px; } }
.faq-container { max-width: 860px; }
.faq-groups { max-width: 860px; }
.faq-group { border-top: 1px solid rgba($w-ink, .18); &:last-child { border-bottom: 1px solid rgba($w-ink, .18); } }
.faq-group-head {
  width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 20px 0; background: none; border: 0; cursor: pointer; font: inherit; color: inherit; text-align: left;
}
.faq-group-title { color: $w-ink; font-size: var(--fs-h3); font-weight: 600; letter-spacing: -.02em; }
.faq-group-meta { display: flex; align-items: center; gap: 12px; color: $w-muted; font-size: .875rem; }
.faq-group-count { min-width: 28px; height: 28px; padding: 0 8px; display: inline-grid; place-items: center; border-radius: 999px; background: $w-band; font-weight: 700; color: $w-ink; font-variant-numeric: tabular-nums; }
.faq-group-chevron { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; border: 1px solid $w-edge; color: $w-ink; transition: transform .25s cubic-bezier(.22, 1, .36, 1); }
.faq-group.open .faq-group-chevron { transform: rotate(180deg); }
.faq-group .faq-container { padding: 0 0 16px; }
@media (prefers-reduced-motion: reduce) { .faq-group-chevron { transition: none; } }

.faq-item {
  border-top: 1px solid $w-rule; cursor: pointer;
  &:first-child { border-top: 0; }
  .faq-header {
    display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px 0;
    .question { flex: 1; margin: 0; color: $w-ink; font-size: 1.05rem; font-weight: 600; line-height: 1.6; }
    .faq-toggle { flex-shrink: 0; color: $w-muted; transition: transform .3s cubic-bezier(.22, 1, .36, 1); &.rotated { transform: rotate(180deg); color: $w-dark; } }
  }
  &:hover .question { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
  .faq-body {
    padding: 0 0 20px;
    .answer { margin: 0 0 8px; max-width: 70ch; color: $w-ink; font-size: 1rem; line-height: 1.75; }
    .faq-helpful { display: inline-block; color: $w-muted; font-size: .875rem; }
  }
}
// the flat (filtered) list sits straight on the paper, so give it the same rule frame
.faq-section > .tt-wrap > .faq-container { border-top: 1px solid rgba($w-ink, .18); border-bottom: 1px solid rgba($w-ink, .18); }
// FAQ expand transition
.faq-expand-enter-active, .faq-expand-leave-active { transition: max-height .3s ease, opacity .3s ease; max-height: 600px; overflow: hidden; }
.faq-expand-enter-from, .faq-expand-leave-to { max-height: 0; opacity: 0; }

// ─── video guides (dusk-ink band) ─────────────────────────────────────
.video-grid {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; width: 100%; margin-top: clamp(28px, 4.5vw, 48px);
  @media (max-width: 1068px) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  @media (max-width: 834px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @media (max-width: 480px) { grid-template-columns: 1fr; }
}
.video-card {
  text-decoration: none; display: flex; flex-direction: column; gap: 12px; color: $w-paper;
  &:hover { .play-overlay { opacity: 1; } .video-title { color: $w-glow; text-decoration: underline; text-underline-offset: 4px; } }
  .thumbnail-wrapper {
    position: relative; width: 100%; aspect-ratio: 1 / 1; border-radius: 16px; overflow: hidden; background: rgba($w-sky, .35);
    .thumbnail { width: 100%; height: 100%; object-fit: cover; display: block; }
    .play-overlay {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .2s ease;
      &::before { content: ''; width: 56px; height: 56px; background: $w-paper; border-radius: 50%; position: absolute; }
      &::after { content: ''; width: 0; height: 0; border-top: 10px solid transparent; border-bottom: 10px solid transparent; border-left: 15px solid $w-dark; position: absolute; margin-left: 4px; }
    }
  }
  .video-title { font-size: 1rem; font-weight: 600; line-height: 1.5; color: $w-paper; transition: color .2s ease; }
}
@media (prefers-reduced-motion: reduce) { .video-card .play-overlay, .video-card .video-title { transition: none; } }
</style>
