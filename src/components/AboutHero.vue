<template>
  <!-- Photographic opening for the 關於 enGo pages (about facelift 2026-12-24). The picture
       "lights up" as the page loads (brightness and scale settle, the building-world motif), then
       drifts as it scrolls away. The team chapter shows the four real portraits instead. -->
  <header class="ah" :class="{ 'ah--portraits': chapter.portraits }">
    <div class="ah-media">
      <div v-if="chapter.portraits" class="ah-portraits">
        <img v-for="p in chapter.portraits" :key="p" :src="p" alt="" decoding="async" fetchpriority="high" />
      </div>
      <img
        v-else
        :src="chapter.image.src"
        :srcset="chapter.image.srcset"
        sizes="100vw"
        :alt="chapter.image.sample ? sampleLabel : ''"
        decoding="async"
        fetchpriority="high"
      />
    </div>
    <span v-if="chapter.image.sample && !chapter.portraits" class="ah-sample">{{ sampleLabel }}</span>
    <div class="ap-wrap ah-text">
      <h1 class="ah-title">{{ title }}</h1>
      <p v-if="lead" class="ah-lead">{{ lead }}</p>
    </div>
  </header>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import type { AboutChapter } from '@/data/aboutChapters'

export default defineComponent({
  name: 'AboutHero',
  props: {
    chapter: { type: Object as PropType<AboutChapter>, required: true },
    title: { type: String, required: true },
    lead: { type: String, default: '' },
    sampleLabel: { type: String, required: true }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';
@import '../css/utils/world';

.ah {
  position: relative;
  min-height: clamp(520px, 82svh, 860px);
  display: flex;
  align-items: flex-end;
  background: $w-dark;
  color: #fff;
  overflow: clip; // clip, not hidden: hidden makes a scroll container and freezes view() timelines inside
  isolation: isolate;

  // the dusk falls from the bottom, where the words sit
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(to top, rgba(11, 18, 28, 0.94) 0%, rgba(11, 18, 28, 0.62) 34%, rgba(11, 18, 28, 0.12) 72%, rgba(11, 18, 28, 0.28) 100%);
  }
}

.ah-media {
  position: absolute;
  inset: 0;
  z-index: -2;

  > img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    animation: ah-lights 1.8s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
}

.ah-portraits {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  height: 100%;
  gap: 2px;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 18%;
    display: block;
    animation: ah-lights 1.6s cubic-bezier(0.22, 1, 0.36, 1) both;

    @for $i from 1 through 4 {
      &:nth-child(#{$i}) {
        animation-delay: #{($i - 1) * 0.12}s;
      }
    }
  }

  @media (max-width: 640px) {
    grid-template-columns: repeat(2, 1fr);
  }
}

.ah-text {
  width: 100%;
  padding-top: 140px;
  padding-bottom: clamp(48px, 7vw, 88px);
}

.ah-title {
  margin: 0;
  max-width: 14ch;
  font-weight: 600;
  font-size: clamp(2.5rem, 6.4vw, 5rem);
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: #fff;
  animation: ah-rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.15s both;
}

.ah-lead {
  margin: clamp(16px, 2vw, 24px) 0 0;
  max-width: 38ch;
  font-weight: 300;
  font-size: clamp(1.125rem, 1.9vw, 1.5rem);
  line-height: 1.45;
  letter-spacing: -0.01em;
  color: rgba(255, 255, 255, 0.86);
  animation: ah-rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.32s both;
}

.ah-sample {
  position: absolute;
  right: 16px;
  bottom: 14px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  font-size: 0.8125rem;
  color: #fff;
}

@keyframes ah-lights {
  from {
    transform: scale(1.08);
    filter: brightness(0.45) saturate(0.8);
  }
  to {
    transform: scale(1);
    filter: none;
  }
}

@keyframes ah-rise {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

// As the page scrolls on, the picture sinks a little slower than the words (CSS scroll timeline).
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .ah-media {
      animation: ah-drift linear both;
      animation-timeline: view();
      animation-range: exit 0% exit 100%;
    }
  }
}

@keyframes ah-drift {
  to {
    transform: translateY(18%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ah-media > img,
  .ah-portraits img,
  .ah-title,
  .ah-lead {
    animation: none;
  }
}
</style>
