<template>
  <section id="core-value" class="ap-page bs-page">
    <!-- the opening picture: the morning the story starts with (about facelift 2026-12-24) -->
    <AboutHero :chapter="chapter" :title="$t('brand.brandStoryTitle')" :lead="$t('brand.intextLogo')" :sample-label="sampleLabel" />
    <AboutRail />

    <!-- tile 1, white: the opening of the story -->
    <div class="ap-tile ap-white">
      <div class="ap-wrap ap-wrap-text">
        <div class="ap-prose bs-prose bs-opening">
          <p class="fade-in" v-html="$t('brand.paragraph1')"></p>
          <p class="fade-in" v-html="$t('brand.paragraph2')"></p>
        </div>
      </div>
    </div>

    <!-- tile 2, parchment: the founder story -->
    <div class="ap-tile ap-parchment">
      <div class="ap-wrap ap-wrap-text">
        <div class="ap-prose bs-prose">
          <p class="fade-in" v-html="$t('brand.paragraph3')"></p>
          <p class="fade-in" v-html="$t('brand.paragraph4')"></p>
        </div>
      </div>
    </div>

    <!-- tile 4, dark: the closing statement -->
    <div class="ap-tile ap-dark">
      <div class="ap-wrap ap-wrap-text ap-center">
        <p class="bs-closing ap-lightup" v-html="$t('brand.paragraph5')"></p>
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
  name: 'BrandStory',
  components: { AboutHero, AboutRail, AboutNext },
  setup() {
    const { locale } = useI18n()

    useScrollReveal('.fade-in', 'visible')

    return {
      locale,
      chapter: aboutChapters[0],
      sampleLabel: computed(() => pickField(locale.value, (solutionsData as any).hero.sample))
    }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';

// the story's first paragraph reads as the lede: larger, the rest at body size
.bs-opening p:first-child {
  font-size: clamp(1.25rem, 2.2vw, 1.625rem);
  line-height: 1.55;
  letter-spacing: -0.015em;
  color: $ink;
}

.bs-closing {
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
