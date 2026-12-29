<template>
  <header class="header">
    <router-link to="/" class="logo" aria-label="enGo home">
      <img class="logo-engo" src="/assets/logo.svg" alt="enGo Logo" />
    </router-link>
    <nav class="menu-container">
      <!-- 最新消息 lives on the home page (#news), so it hangs off 首頁 -->
      <div class="dropdown">
        <router-link to="/" class="dropdown-trigger" data-track="nav:home">{{ $t('homeTitle') }}</router-link>
        <div class="dropdown-content">
          <router-link :to="{ path: '/', hash: '#news' }">{{ $t('newsTitle') }}</router-link>
        </div>
      </div>
      <!-- 關於 enGo: a panel with a picture of each chapter (about facelift 2026-12-24) -->
      <NavPanel :trigger="{ to: '/brand', label: $t('aboutTitle'), track: 'nav:about' }" :items="aboutItems" :sample-label="sampleLabel" />

      <!-- 解決方案 is the main entry (Sean 2026-11-24): visitors pick their area first; products sit under it. -->
      <NavPanel :trigger="{ to: '/solutions/home', label: lt(sol.nav.title), track: 'nav:solutions' }" :items="solutionItems" :sample-label="sampleLabel" />
      <router-link to="/packages" data-track="nav:packages">{{ $t('product.packages.tag') }}</router-link>
      
      <a :href="shopUrl" target="_blank" rel="noopener" @click.prevent="toMall" data-track="nav:mall">{{ $t('mallTitle') }}</a>
      <!-- 常見問題 is a section of 使用教學, so it hangs off it -->
      <div class="dropdown">
        <router-link to="/tutorial" class="dropdown-trigger" data-track="nav:tutorial">{{ $t('tutorialTitle') }}</router-link>
        <div class="dropdown-content">
          <router-link :to="{ path: '/tutorial', hash: '#faq' }">{{ $t('faqTitle') }}</router-link>
        </div>
      </div>
      <router-link to="/cases" data-track="nav:cases">{{ $t('casesTitle') }}</router-link>
      <select
        v-model="selectedLanguage"
        @change="changeLanguage"
        id="language-dropdown"
        class="language-dropdown"
        aria-label="Language"
      >
        <option v-for="l in languages" :key="l.value" :value="l.value" :lang="l.lang">{{ l.label }}</option>
      </select>
    </nav>
    <!-- One action, visible at every width (critique F4/F16, 2026-12-20): the drawer and the footer keep their own links. -->
    <div class="header-actions">
      <router-link to="/contact" class="header-cta" data-track="nav:contact">{{ $t('contactTitle') }}</router-link>
    <button ref="menuBtn" class="menu-icon" type="button" aria-label="Menu" aria-controls="mobile-menu" :aria-expanded="open" @click="toggleMenu()">
      <div class="bar"></div>
      <div class="bar"></div>
      <div class="bar"></div>
    </button>
    </div>
  </header>
  <div class="menu-scrim" :class="{ 'is-open': open }" aria-hidden="true" @click="closeMenu()"></div>
  <div
    id="mobile-menu"
    ref="drawer"
    class="collapsible-menu-container"
    :class="{ hidden: !open }"
    role="dialog"
    aria-modal="true"
    aria-label="Menu"
    :inert="!open"
    @keydown="onDrawerKey"
  >
    <div class="drawer-top">
      <select
        v-model="selectedLanguage"
        @change="changeLanguage"
        id="language-dropdown-in-menu"
        class="language-dropdown"
        aria-label="Language"
      >
        <option v-for="l in languages" :key="l.value" :value="l.value" :lang="l.lang">{{ l.label }}</option>
      </select>
      <button ref="closeBtn" class="close-menu" type="button" aria-label="Close menu" @click="closeMenu()">
        <img class="close-menu-icon" src="/images/close-line-icon.svg" alt="" />
      </button>
    </div>
    <nav class="collapsible-menu-nav">
      <div class="menu">
        <router-link to="/">{{ $t('homeTitle') }}</router-link>
        <router-link :to="{ path: '/', hash: '#news' }" class="sublink">{{ $t('newsTitle') }}</router-link>
        <router-link to="/brand">{{ $t('aboutTitle') }}</router-link>
        <router-link to="/brand" class="sublink">{{ $t('brand.brandStoryTitle') }}</router-link>
        <router-link to="/core" class="sublink">{{ $t('coreValueTitle') }}</router-link>
        <router-link to="/mission" class="sublink">{{ $t('missionTitle') }}</router-link>
        <router-link to="/team" class="sublink">{{ $t('teamTitle') }}</router-link>
        <!--<router-link to="/vision" class="sublink">{{ $t('visionTitle') }}</router-link>-->
        <router-link to="/ecosystem" class="sublink">{{ $t('ecosystemTitle') }}</router-link>

        <!-- Solutions are the main entry: grouped as a disclosure so the drawer stays short. -->
        <button
          type="button"
          class="menu-disclosure"
          :aria-expanded="solOpen"
          aria-controls="mobile-solutions"
          @click="solOpen = !solOpen"
        >
          <span>{{ lt(sol.nav.title) }}</span>
          <svg class="menu-chevron" viewBox="0 0 10 6" width="12" height="8" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <div id="mobile-solutions" class="menu-group" :hidden="!solOpen">
          <router-link v-for="s in sol.solutions" :key="'m-' + s.id" :to="`/solutions/${s.id}`" class="sublink">{{ lt(s.area) }}</router-link>
          <router-link to="/product" class="sublink">{{ lt(sol.nav.products) }}</router-link>
        </div>
        <router-link to="/packages">{{ $t('product.packages.tag') }}</router-link>
        <a :href="shopUrl" target="_blank" rel="noopener" @click.prevent="toMall">{{ $t('mallTitle') }}</a>
        <router-link to="/tutorial">{{ $t('tutorialTitle') }}</router-link>
        <router-link :to="{ path: '/tutorial', hash: '#faq' }" class="sublink">{{ $t('faqTitle') }}</router-link>
        <router-link to="/cases">{{ $t('casesTitle') }}</router-link>
        <router-link to="/contact">{{ $t('contactTitle') }}</router-link>
      </div>
    </nav>
    <div class="drawer-cta">
      <router-link to="/contact" class="drawer-cta-btn" data-track="nav:drawer-cta">{{ lt(sol.hero.counterAction) }}</router-link>
    </div>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { changeLocale, type LanguageType, i18n } from '../i18n'
import { openShop, SHOP_URL } from '@/utils/shopUrl'
import { pushUnlocalized, refreshMeta } from '@/router'
import solutionsData from '@/data/solutions.json'
import { useLocaleText } from '@/composables/useLocaleText'
import { planLanguageSwitch } from '@/utils/localePaths'
import { aboutChapters } from '@/data/aboutChapters'
import NavPanel from '@/components/NavPanel.vue'

export default defineComponent({
  name: 'SiteHeader',
  components: { NavPanel },
  setup() {
    const { lt } = useLocaleText()
    const { t } = useI18n()
    const sol = solutionsData as any

    // The two header panels: every item carries a picture (photographs; 示意 ones are tagged).
    const sampleLabel = computed(() => lt(sol.hero.sample))
    const aboutItems = computed(() =>
      aboutChapters.map((c) => ({ to: c.to, title: t(c.titleKey), lead: c.leadKey ? t(c.leadKey) : lt(c.lead), image: c.image, portraits: c.portraits }))
    )
    const building = (name: string) => ({
      src: `/images/building/${name}-900.webp`,
      srcset: `/images/building/${name}-900.webp 900w, /images/building/${name}-1600.webp 1600w`,
      sample: true
    })
    const solutionItems = computed(() => [
      ...sol.solutions.map((s: any) => ({
        to: `/solutions/${s.id}`,
        title: s.product ? `${lt(s.area)} · ${s.product}` : lt(s.area),
        lead: String(lt(s.title)).replace(/\s*\n\s*/g, ''),
        image: building(s.image || 'hero-building-dusk')
      })),
      {
        to: '/product',
        title: lt(sol.nav.products),
        image: { src: '/images/screens/01-home-tablet-1000.webp' }
      }
    ])
    const selectedLanguage = ref<LanguageType>(i18n.global.locale.value || 'zh')
    const router = useRouter()

    // Opening /en sets the locale from the URL, so the dropdown has to follow —
    // otherwise the page is in English while the switcher still reads 中文.
    watch(
      () => i18n.global.locale.value,
      (lang) => {
        if (lang && lang !== selectedLanguage.value) selectedLanguage.value = lang as LanguageType
      },
      { immediate: true }
    )

    // Endonyms: each language is named in itself, so a visitor who cannot read the page can still find theirs.
    const languages: Array<{ value: LanguageType; label: string; lang: string }> = [
      { value: 'zh', label: '繁體中文', lang: 'zh-Hant' },
      { value: 'zhCN', label: '简体中文', lang: 'zh-Hans' },
      { value: 'en', label: 'English', lang: 'en' },
      { value: 'ja', label: '日本語', lang: 'ja' },
      { value: 'fr', label: 'Français', lang: 'fr' },
      { value: 'es', label: 'Español', lang: 'es' }
    ]

    // Drawer state. aria-expanded on the button, Esc and a Tab trap inside the dialog,
    // focus moves in on open and back to the button on close.
    const route = useRoute()
    const open = ref(false)
    const solOpen = ref(route.path.includes('/solutions/'))
    const drawer = ref<HTMLElement | null>(null)
    const closeBtn = ref<HTMLButtonElement | null>(null)
    const menuBtn = ref<HTMLButtonElement | null>(null)

    const setMenu = (next: boolean) => {
      if (open.value === next) return
      open.value = next
      document.documentElement.classList.toggle('menu-open', next)
      if (next) {
        solOpen.value = solOpen.value || route.path.includes('/solutions/')
        nextTick(() => window.setTimeout(() => closeBtn.value?.focus(), 60))
      } else {
        menuBtn.value?.focus({ preventScroll: true })
      }
    }
    const closeMenu = () => setMenu(false)
    const toggleMenu = () => setMenu(!open.value)
    // A tap on a menu link navigates: close the drawer so the new page is visible.
    router.afterEach(() => {
      // a header menu opened by keyboard focus would otherwise stay open on the new page
      const el = document.activeElement as HTMLElement | null
      if (el && el.closest('.menu-container .dropdown')) el.blur()
      if (open.value) {
        open.value = false
        document.documentElement.classList.remove('menu-open')
      }
    })

    const focusables = () =>
      Array.from(drawer.value?.querySelectorAll<HTMLElement>('a[href], button, select, [tabindex]:not([tabindex="-1"])') || []).filter(
        (el) => !el.closest('[hidden]') && el.offsetParent !== null
      )
    const onDrawerKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeMenu()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      const active = document.activeElement
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    const onGlobalEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open.value) closeMenu()
    }
    document.addEventListener('keydown', onGlobalEsc)
    onBeforeUnmount(() => {
      document.removeEventListener('keydown', onGlobalEsc)
      document.documentElement.classList.remove('menu-open')
    })

    // zh, zhCN and en are the locales with real URLs (/, /zh-cn, /en), so
    // switching between them has to move the address bar — otherwise the page
    // contradicts its own hreflang and the visitor cannot share what they are
    // looking at. Uses pushUnlocalized: the router would otherwise rewrite the
    // target back into the language of the page being left.
    const changeLanguage = async () => {
      const lang = selectedLanguage.value
      const { path, query, hash } = router.currentRoute.value
      const plan = planLanguageSwitch(path, lang)
      // Set the locale first: when the address does not change (fr → 中文 on
      // /product) no navigation runs, so the router guard never would.
      await changeLocale(plan.setLocale)
      if (plan.push) pushUnlocalized({ path: plan.push, query, hash })
      // ja/fr/es have no address of their own: without this the page stayed marked as Chinese
      // (screen reader voice, CJK punctuation glyphs, browser translation) until the next navigation.
      else refreshMeta()
    }

    // enGo 安購商城: front page of the new storefront (utils/shopUrl)
    const toMall = () => {
      openShop()
    }

    return {
      selectedLanguage,
      lt,
      sol,
      sampleLabel,
      aboutItems,
      solutionItems,
      shopUrl: SHOP_URL,
      languages,
      open,
      solOpen,
      drawer,
      closeBtn,
      menuBtn,
      closeMenu,
      onDrawerKey,
      toggleMenu,
      changeLanguage,
      toMall
    }
  }
})
</script>
