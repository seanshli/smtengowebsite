<template>
  <!-- msn- namespace: the old class names collided with _about.scss's global
       .mission-section (display:flex row), so this page owns its layout. -->
  <section id="mission" class="ap-page msn-page">
    <!-- the family photograph opens the page (about facelift 2026-12-24) -->
    <AboutHero :chapter="chapter" :title="$t('missionTitle')" :lead="$t('missionSubtitle')" :sample-label="sampleLabel" />
    <AboutRail />

    <!-- tile 2, parchment: the mission statement, set large -->
    <div class="ap-tile ap-parchment">
      <div class="ap-wrap ap-wrap-text">
        <blockquote class="msn-quote fade-in">
          <p>{{ $t('fiveValues') }}</p>
        </blockquote>
      </div>
    </div>

    <!-- tile 3, white: the three values as cards -->
    <div class="ap-tile ap-white">
      <div class="ap-wrap">
        <div class="ap-grid ap-grid-3">
          <div class="ap-card msn-value fade-in" v-html="$t('fiveValues1')"></div>
          <div class="ap-card msn-value fade-in" v-html="$t('fiveValues2')"></div>
          <div class="ap-card msn-value fade-in" v-html="$t('fiveValues3')"></div>
        </div>
      </div>
    </div>

    <!-- tile 4, dark: closing statement -->
    <div class="ap-tile ap-dark">
      <div class="ap-wrap ap-wrap-text ap-center">
        <p class="msn-closing ap-lightup" v-html="$t('missionConclusion')"></p>
      </div>
    </div>

    <AboutNext />
  </section>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useScrollReveal } from '../composables/useScrollReveal'
import AboutHero from '../components/AboutHero.vue'
import AboutRail from '../components/AboutRail.vue'
import AboutNext from '../components/AboutNext.vue'
import { aboutChapters } from '../data/aboutChapters'
import solutionsData from '../data/solutions.json'
import { pickField } from '../composables/useLocaleText'

export default defineComponent({
  name: 'Mission',
  components: { AboutHero, AboutRail, AboutNext },
  setup() {
    const { locale } = useI18n()

    useScrollReveal('.fade-in', 'visible')

    return {
      locale,
      chapter: aboutChapters[2],
      sampleLabel: computed(() => pickField(locale.value, (solutionsData as any).hero.sample))
    }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';

.msn-quote {
  margin: 0;

  p {
    margin: 0;
    font-weight: 600;
    font-size: clamp(1.75rem, 3.4vw, 3rem);
    line-height: 1.2;
    letter-spacing: -0.02em;
    color: $ink;
  }
}

.msn-value {
  padding: 32px;
  font-size: 1.0625rem;
  line-height: 1.6;
  letter-spacing: -0.022em;
  color: $ink-80;

  @media (max-width: 640px) {
    padding: 24px;
  }

  // the locale strings mark the card title with <font color="e05a35">
  :deep(font[color]) {
    display: block;
    font-weight: 600;
    font-size: 1.3125rem;
    line-height: 1.25;
    letter-spacing: -0.01em;
    color: $ink;
    margin-bottom: 12px;
  }
}

.msn-closing {
  margin: 0;
  font-weight: 600;
  font-size: clamp(1.5rem, 3.2vw, 2.5rem);
  line-height: 1.3;
  letter-spacing: -0.02em;
  color: #fff;

  :deep(font[color]) {
    color: #fff;
    font-weight: 600;
  }
}
</style>
