<template>
  <!-- ed-footer: Apple dense-link footer on parchment. Plain-text columns,
       the vector wordmark with a living eye (FooterMark), text social links, no rules. -->
  <footer class="ed-footer">
    <div class="ft-inner">
      <div class="ft-top">
        <div class="ft-brand">
          <FooterMark :label="tx('enGo 首頁', 'enGo 首页', 'enGo home', { ja: 'enGo ホーム', fr: 'Accueil enGo', es: 'Inicio de enGo' })" />
          <p class="ft-tag">
            {{ tx('把智慧生活，寫進每一天。', '把智慧生活，写进每一天。', 'Smart living, written into every day.', { ja: 'スマートな暮らしを、毎日に刻む。', fr: 'Une vie connectée, écrite dans chaque journée.', es: 'La vida inteligente, escrita en cada día.' }) }}
          </p>
        </div>

        <nav class="ft-cols" aria-label="footer navigation">
          <div class="ft-col">
            <p class="ft-col-title">{{ $t('footer.product') }}</p>
            <router-link to="/product">{{ $t('footer.firstLink') }}</router-link>
            <span class="ft-link" @click="jumpToProduct">{{ $t('footer.secondLink') }}</span>
            <router-link to="/enviro">{{ $t('enviroTitle') }}</router-link>
            <router-link to="/product#shop">{{ $t('product.shop.title') }}</router-link>
            <router-link to="/packages">{{ $t('product.packages.tag') }}</router-link>
          </div>

          <div class="ft-col">
            <p class="ft-col-title">{{ $t('footer.about') }}</p>
            <router-link to="/brand">{{ $t('brand.brandStoryTitle') }}</router-link>
            <router-link to="/core">{{ $t('coreValueTitle') }}</router-link>
            <router-link to="/team">{{ $t('teamTitle') }}</router-link>
            <router-link to="/ecosystem">{{ $t('ecosystemTitle') }}</router-link>
          </div>

          <div class="ft-col">
            <p class="ft-col-title">{{ $t('contactTitle') }}</p>
            <!-- 最新消息 is a home-page section, so it sits with 首頁 -->
            <router-link to="/">{{ $t('homeTitle') }}</router-link>
            <!-- directly under 首頁: 最新消息 is a section of the home page -->
            <router-link :to="{ path: '/', hash: '#news' }">{{ $t('newsTitle') }}</router-link>
            <router-link to="/tutorial">{{ $t('tutorialTitle') }}</router-link>
            <!-- 常見問題 is a section of 使用教學 -->
            <router-link :to="{ path: '/tutorial', hash: '#faq' }">{{ $t('faqTitle') }}</router-link>
            <router-link to="/cases">{{ $t('casesTitle') }}</router-link>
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
import { computed, defineComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocaleText } from '../composables/useLocaleText'
import { useRouter } from 'vue-router'
import FooterMark from '../components/FooterMark.vue'

export default defineComponent({
  name: 'Footer',
  components: { FooterMark },
  setup() {
    const { t } = useI18n()
    const { isZh, tx } = useLocaleText()
    const router = useRouter()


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

    const jumpToProduct = () => {
      router.push({ name: 'product', query: { jump: 'oxygen' } })
    }
    const jumpToProduct1 = () => {
      router.push({ name: 'product', query: { jump: 'oxygen1' } })
    }

    return { isZh, tx, copyright, jumpToProduct, jumpToProduct1, legalDoc }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';

.ed-footer {
  background: $parchment;
  color: $ink-80;
  padding: 72px 5vw 40px;
}

.ft-inner {
  max-width: 1100px;
  margin: 0 auto;
}

.ft-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 48px;
  flex-wrap: wrap;
}

.ft-tag {
  margin-top: 18px;
  font-weight: 400;
  font-size: 17px;
  line-height: 1.47;
  color: $ink-80;
}

.ft-cols {
  display: flex;
  gap: clamp(32px, 6vw, 80px);
  flex-wrap: wrap;
}

.ft-col {
  display: flex;
  flex-direction: column;

  a,
  .ft-link {
    margin: 0; // a global rule gives <a> side margins; keep column edges flush
    color: $ink-80;
    font-size: 17px;
    font-weight: 400;
    display: flex;
    align-items: center;
    min-height: 44px;
    line-height: 1.4;
    text-decoration: none;
    cursor: pointer;
    transition: color 0.2s ease;

    &:hover,
    &:focus-visible {
      color: $brand-orange-text;
    }
  }
}

.ft-col-title {
  font-weight: 600;
  font-size: 14px;
  line-height: 1.43;
  color: $ink;
  margin-bottom: 8px;
}

.ft-bottom {
  margin-top: 56px;
  padding-top: 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ft-social {
  display: flex;
  flex-wrap: wrap;
  gap: 26px;

  a {
    margin: 0;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    min-width: 44px;
    font-weight: 600;
    font-size: 14px;
    color: $ink;
    text-decoration: none;
    transition: color 0.2s ease;

    &:hover,
    &:focus-visible {
      color: $brand-orange-text;
    }
  }
}

.ft-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  font-size: 13px;
  line-height: 1.5;
  color: $ink-80;

  a {
    margin: 0;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: inherit;
    text-decoration: none;
    transition: color 0.2s ease;

    &:hover {
      color: $brand-orange-text;
    }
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
  color: $ink-80;
}

@media (max-width: 768px) {
  .ed-footer {
    // extra room for the floating LINE/chat button
    padding: 56px 7vw 96px;
  }

  .ft-top {
    flex-direction: column;
    gap: 36px;
  }

  .ft-cols {
    width: 100%;
    justify-content: space-between;
    gap: 28px;
  }
}
</style>
