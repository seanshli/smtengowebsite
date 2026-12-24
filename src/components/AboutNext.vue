<template>
  <!-- The way on to the next chapter: the whole band is one link, its picture lights up on hover. -->
  <router-link :to="next.to" class="an" data-track="about:next">
    <div class="an-media" aria-hidden="true">
      <div v-if="next.portraits" class="an-portraits">
        <img v-for="p in next.portraits" :key="p" :src="p" alt="" loading="lazy" decoding="async" />
      </div>
      <img v-else :src="next.image.src" :srcset="next.image.srcset" sizes="(max-width: 834px) 100vw, 50vw" alt="" loading="lazy" decoding="async" />
      <span v-if="next.image.sample && !next.portraits" class="an-sample">{{ sampleLabel }}</span>
    </div>
    <div class="an-text">
      <span class="an-label">{{ wraps ? tx('回到開頭', '回到开头', 'Back to the start', { ja: '最初に戻る', fr: 'Revenir au début', es: 'Volver al inicio' }) : tx('下一章', '下一章', 'Next chapter', { ja: '次の章', fr: 'Chapitre suivant', es: 'Siguiente capítulo' }) }}</span>
      <span class="an-title">{{ $t(next.titleKey) }}<IconArrow class="an-arrow" /></span>
      <span class="an-lead">{{ next.leadKey ? $t(next.leadKey) : lt(next.lead) }}</span>
    </div>
  </router-link>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue'
import { useRoute } from 'vue-router'
import { aboutChapters, chapterIndex } from '@/data/aboutChapters'
import { useLocaleText } from '@/composables/useLocaleText'
import solutionsData from '@/data/solutions.json'
import IconArrow from './IconArrow.vue'

export default defineComponent({
  name: 'AboutNext',
  components: { IconArrow },
  setup() {
    const route = useRoute()
    const { tx, lt } = useLocaleText()
    const i = computed(() => chapterIndex(route.path))
    const wraps = computed(() => i.value === aboutChapters.length - 1)
    const next = computed(() => aboutChapters[(i.value + 1) % aboutChapters.length])
    const sampleLabel = computed(() => lt((solutionsData as any).hero.sample))
    return { next, wraps, tx, lt, sampleLabel }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';
@import '../css/utils/world';

.an {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: clamp(320px, 38vw, 480px);
  background: $w-dark;
  color: #fff;
  text-decoration: none;
  overflow: clip;

  @media (max-width: 834px) {
    grid-template-columns: 1fr;
  }

  &:focus-visible {
    outline: 3px solid $orange2;
    outline-offset: -3px;
  }
}

.an-media {
  position: relative;
  overflow: hidden;
  min-height: 240px;

  > img,
  .an-portraits img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: brightness(0.62);
    transform: scale(1.04);
    transition: transform 1.2s cubic-bezier(0.22, 1, 0.36, 1), filter 0.8s ease;
  }
}

.an-portraits {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2px;

  img {
    position: relative !important;
    object-position: 50% 18%;
  }
}

.an-sample {
  position: absolute;
  left: 12px;
  bottom: 10px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  font-size: 0.8125rem;
  color: #fff;
}

.an-text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: clamp(32px, 6vw, 88px);
}

.an-label {
  font-size: 0.9375rem;
  color: $on-dark-muted;
}

.an-title {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  font-weight: 600;
  font-size: clamp(2rem, 4.2vw, 3.25rem);
  line-height: 1.1;
  letter-spacing: -0.025em;
}

.an-arrow {
  width: 0.6em;
  height: 0.6em;
  color: $orange2;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.an-lead {
  max-width: 40ch;
  font-size: 1.0625rem;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.78);
}

.an:hover,
.an:focus-visible {
  .an-media > img,
  .an-portraits img {
    filter: brightness(1);
    transform: scale(1);
  }

  .an-arrow {
    transform: translateX(6px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .an-media > img,
  .an-portraits img,
  .an-arrow {
    transition: none;
  }
}
</style>
