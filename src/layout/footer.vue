<template>
  <!-- Building-world footer (critique F5, 2026-12-20): terrazzo band, the site's own tagline,
       the five solution areas first, then products, about and help. -->
  <footer class="ed-footer">
    <div class="ft-inner">
      <div class="ft-top">
        <div class="ft-brand">
          <FooterMark :label="tx('enGo 首頁', 'enGo 首页', 'enGo home', { ja: 'enGo ホーム', fr: 'Accueil enGo', es: 'Inicio de enGo' })" />
          <p class="ft-tag">{{ tagline }}</p>
        </div>

        <nav class="ft-cols" aria-label="footer navigation">
          <div class="ft-col">
            <p class="ft-col-title">{{ lt(sol.nav.title) }}</p>
            <router-link v-for="s in sol.solutions" :key="'ft-' + s.id" :to="`/solutions/${s.id}`">{{ lt(s.area) }}</router-link>
          </div>

          <div class="ft-col">
            <p class="ft-col-title">{{ $t('footer.product') }}</p>
            <router-link to="/product">{{ lt(sol.nav.products) }}</router-link>
            <router-link to="/enviro">{{ $t('enviroTitle') }}</router-link>
            <router-link to="/packages">{{ $t('product.packages.tag') }}</router-link>
            <a :href="shopUrl" target="_blank" rel="noopener" data-track="footer:mall">{{ $t('mallTitle') }} <IconArrow external /></a>
          </div>

          <div class="ft-col">
            <p class="ft-col-title">{{ $t('footer.about') }}</p>
            <router-link to="/brand">{{ $t('brand.brandStoryTitle') }}</router-link>
            <router-link to="/core">{{ $t('coreValueTitle') }}</router-link>
            <router-link to="/team">{{ $t('teamTitle') }}</router-link>
            <router-link to="/ecosystem">{{ $t('ecosystemTitle') }}</router-link>
            <router-link :to="{ path: '/', hash: '#news' }">{{ $t('newsTitle') }}</router-link>
          </div>

          <div class="ft-col">
            <!-- was titled 聯絡我們 while holding navigation (critique heuristic 6) -->
            <p class="ft-col-title">{{ tx('服務與支援', '服务与支持', 'Help', { ja: 'サポート', fr: 'Aide', es: 'Ayuda' }) }}</p>
            <router-link to="/tutorial">{{ $t('tutorialTitle') }}</router-link>
            <router-link :to="{ path: '/tutorial', hash: '#faq' }">{{ $t('faqTitle') }}</router-link>
            <router-link to="/cases">{{ $t('casesTitle') }}</router-link>
            <router-link to="/guides/choosing-community-system">{{ tx('社區系統選購指南', '社区系统选购指南', 'System buying guide', { ja: 'システム選び方ガイド', fr: 'Guide de choix', es: 'Guía de compra' }) }}</router-link>
            <router-link to="/guides/smart-home-renovation">{{ tx('裝修前智慧家居規劃', '装修前智慧家居规划', 'Smart home renovation', { ja: 'リフォーム前の計画', fr: 'Rénovation connectée', es: 'Reforma inteligente' }) }}</router-link>
            <router-link to="/guides/fresh-air-and-dehumidifying">{{ tx('換氣與除濕設備比較', '换气与除湿设备比较', 'Ventilation and damp', { ja: '換気と除湿の比較', fr: 'Ventilation et humidité', es: 'Ventilación y humedad' }) }}</router-link>
            <router-link to="/contact">{{ $t('footer.contactUs') }}</router-link>
            <router-link to="/login">{{ $t('login') }}</router-link>
          </div>
        </nav>
      </div>

      <div class="ft-bottom">
        <div class="ft-social">
          <a href="https://www.facebook.com/smtengo" data-track="footer:facebook" target="_blank" rel="me noopener noreferrer">Facebook</a>
          <a href="https://lin.ee/THIUSjW" data-track="footer:line" target="_blank" rel="me noopener noreferrer">LINE</a>
          <a href="https://www.instagram.com/engo_smtengo" data-track="footer:instagram" target="_blank" rel="me noopener noreferrer">Instagram</a>
          <a href="https://www.youtube.com/@enGo%E6%99%BA%E6%85%A7%E7%AE%A1%E5%AE%B6" data-track="footer:youtube" target="_blank" rel="me noopener noreferrer">YouTube</a>
        </div>

        <div class="ft-meta">
          <span>{{ copyright }}</span>
          <span>{{ $t('footer.time') }}</span>
          <span>
            <a href="tel:+886-2-27510218">{{ $t('footer.phone') }}</a>
            ｜{{ $t('footer.customer') }}
          </span>
          <span class="ft-legal">
            <a :href="legalDoc('return-policy')">{{ $t('footer.returnPolicy') }}</a>
            <i>·</i>
            <a :href="legalDoc('privacy')">{{ $t('footer.privacyPolicy') }}</a>
            <i>·</i>
            <a :href="legalDoc('terms')">{{ $t('footer.termsOfService') }}</a>
            <i>·</i>
            <router-link to="/legal" data-track="footer:legal">{{ tx('法務文件中心', '法务文件中心', 'Legal Center', { ja: '法務ドキュメントセンター', fr: 'Centre juridique', es: 'Centro legal' }) }}</router-link>
          </span>
        </div>
      </div>
    </div>
  </footer>
</template>

<script lang="ts">
import { computed, defineAsyncComponent, defineComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocaleText } from '../composables/useLocaleText'
// Footer animation: far below the fold, so it stays out of the entry script.
const FooterMark = defineAsyncComponent(() => import('../components/FooterMark.vue'))
import IconArrow from '../components/IconArrow.vue'
import solutionsData from '@/data/solutions.json'
import { SHOP_URL } from '@/utils/shopUrl'

export default defineComponent({
  name: 'SiteFooter',
  components: { FooterMark, IconArrow },
  setup() {
    const { t, locale } = useI18n()
    const { isZh, tx, lt } = useLocaleText()
    const sol = solutionsData as any
    // The site's one tagline is the hero line; the footer repeats it on one line.
    const tagline = computed(() => {
      const spaced = ['en', 'fr', 'es'].includes(String(locale.value))
      return lt(sol.hero.title).replace(/\n/g, spaced ? ' ' : '')
    })


    // The legal documents are static pages, not routes, and exist in two
    // languages only. Chinese readers get the Traditional Chinese originals
    // (which remain the governing text); everyone else gets the English
    // translation rather than a page they cannot read.
    const legalDoc = (name: string) =>
      isZh.value ? `/${name}.html` : `/${name}-en.html`
    // Locale strings say "© 2024"; keep the year current without touching 6 files.
    const copyright = computed(() =>
      String(t('footer.copyright')).replace(/20\d{2}/, String(new Date().getFullYear()))
    )

    return { isZh, tx, lt, sol, tagline, shopUrl: SHOP_URL, copyright, legalDoc }
  }
})
</script>

<style scoped lang="scss">
// Building world (DESIGN.md): terrazzo band, world ink and muted, action-hover for hovered links.
$ink: #1c2430;
$muted: #4a525c;
$band: #e6e0d5;
$link-hover: #a6400d;

.ed-footer {
  background: $band;
  color: $muted;
  padding: clamp(48px, 7vw, 80px) var(--w-gutter) 40px;
}

.ft-inner {
  max-width: var(--w-max);
  margin: 0 auto;
}

.ft-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr);
  gap: 40px clamp(32px, 5vw, 72px);
  align-items: start;
}

.ft-tag {
  margin: 18px 0 0;
  max-width: 20em;
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.5;
  color: $ink;
  text-wrap: balance;
}

.ft-cols {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px clamp(20px, 3vw, 48px);
}

.ft-col {
  display: flex;
  flex-direction: column;
  min-width: 0;

  a {
    margin: 0; // a global rule gives <a> side margins; keep column edges flush
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 40px;
    color: $muted;
    font-size: 0.9375rem;
    line-height: 1.4;
    text-decoration: none;
    transition: color 0.2s ease;

    &:hover { color: $link-hover; text-decoration: underline; text-underline-offset: 4px; }
    &:focus-visible { outline: 2px solid #c94f12; outline-offset: 2px; }
  }
}

.ft-col-title {
  margin: 0 0 6px;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.43;
  color: $ink;
}

.ft-bottom {
  margin-top: clamp(40px, 5vw, 56px);
  padding-top: 20px;
  border-top: 1px solid rgba($ink, 0.18);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ft-social {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;

  a {
    margin: 0;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    min-width: 44px;
    font-weight: 700;
    font-size: 0.875rem;
    color: $ink;
    text-decoration: none;

    &:hover { color: $link-hover; text-decoration: underline; text-underline-offset: 4px; }
    &:focus-visible { outline: 2px solid #c94f12; outline-offset: 2px; }
  }
}

.ft-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: $muted;

  a {
    margin: 0;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: inherit;
    text-decoration: none;

    &:hover { color: $link-hover; text-decoration: underline; text-underline-offset: 3px; }
    &:focus-visible { outline: 2px solid #c94f12; outline-offset: 2px; }
  }
}

.ft-legal {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
}

.ft-legal i {
  font-style: normal;
  margin: 0 6px;
}

@media (max-width: 1024px) {
  .ft-top { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
  .ed-footer { padding-bottom: 104px; } // room for the chat launcher and the consent bar
  .ft-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (prefers-reduced-motion: reduce) {
  .ft-col a { transition: none; }
}
</style>
