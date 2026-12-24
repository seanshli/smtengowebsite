<template>
  <!-- The five 關於 enGo pages as chapters of one story: this bar sits under each page's
       opening picture and sticks under the header on wide screens. -->
  <nav class="ar" :aria-label="$t('aboutTitle')">
    <ol class="ar-list">
      <li v-for="(c, i) in aboutChapters" :key="c.to">
        <router-link :to="c.to" class="ar-link" :class="{ 'is-current': i === current }" :aria-current="i === current ? 'page' : undefined">
          {{ $t(c.titleKey) }}
        </router-link>
      </li>
    </ol>
  </nav>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue'
import { useRoute } from 'vue-router'
import { aboutChapters, chapterIndex } from '@/data/aboutChapters'

export default defineComponent({
  name: 'AboutRail',
  setup() {
    const route = useRoute()
    const current = computed(() => chapterIndex(route.path))
    return { aboutChapters, current }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';

.ar {
  position: sticky;
  top: 60px; // the fixed header's height on desktop
  z-index: 2;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid $hairline;

  @media (max-width: 1024px) {
    position: relative;
    top: 0;
  }
}

.ar-list {
  list-style: none;
  margin: 0 auto;
  padding: 0 clamp(12px, 5vw, 56px);
  max-width: 1240px;
  display: flex;
  gap: clamp(4px, 1.6vw, 24px);
  overflow-x: auto;
  scrollbar-width: none;
  scroll-snap-type: x proximity;

  &::-webkit-scrollbar {
    display: none;
  }

  li {
    flex: none;
    scroll-snap-align: start;
  }
}

.ar-link {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 52px;
  padding: 0 8px;
  font-size: 0.9375rem;
  letter-spacing: -0.01em;
  color: $ink-80;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.2s ease;

  &::after {
    content: '';
    position: absolute;
    left: 8px;
    right: 8px;
    bottom: -1px;
    height: 2px;
    border-radius: 2px;
    background: $brand-orange;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:hover {
    color: $ink;

    &::after {
      transform: scaleX(0.35);
    }
  }

  &.is-current {
    color: $ink;
    font-weight: 600;

    &::after {
      transform: scaleX(1);
    }
  }

  &:focus-visible {
    outline: 2px solid $brand-orange-text;
    outline-offset: -4px;
    border-radius: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ar-link::after {
    transition: none;
  }
}
</style>
