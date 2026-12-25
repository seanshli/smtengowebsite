<template>
  <!-- The questions people ask at the 管理室 desk before they start. -->
  <section id="qa" class="qa" :class="{ 'is-scoped': !!area }" aria-labelledby="qa-title">
    <div class="qa-inner">
      <div class="qa-side">
        <h2 id="qa-title" class="qa-title">{{ lt(qa.title) }}</h2>
        <div v-if="!area" class="qa-more">
          <p class="qa-more-title">{{ lt(qa.moreTitle) }}</p>
          <p class="qa-more-lede">{{ lt(qa.moreLede) }}</p>
          <div class="qa-more-row">
            <router-link :to="contactTo" class="qa-btn" data-track="qa:ask:home">{{ lt(hero.counterAction) }}</router-link>
            <a href="https://lin.ee/THIUSjW" target="_blank" rel="noopener" class="qa-btn qa-btn-ghost" data-track="qa:line">LINE <IconArrow external /></a>
          </div>
        </div>
        <!-- A solution page already has the full ask panel above, so its questions end in one plain link. -->
        <p v-else class="qa-more-line">{{ lt(qa.moreTitle) }} <router-link :to="contactTo" class="qa-link" :data-track="'qa:ask:' + area">{{ lt(hero.counterAction) }} <IconArrow /></router-link></p>
      </div>

      <div class="qa-list">
        <details v-for="it in shown" :key="it.id" class="qa-item" @toggle="onToggle($event, it)">
          <summary class="qa-q">
            <span class="qa-swatch" aria-hidden="true"></span>
            <span class="qa-q-text">{{ lt(it.q) }}</span>
            <svg class="qa-mark" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>
          </summary>
          <p class="qa-a">{{ lt(it.a) }}</p>
        </details>
        <nav v-if="!area" class="qa-areas" aria-labelledby="qa-areas-title">
          <p id="qa-areas-title" class="qa-areas-title">{{ lt(qa.byArea) }}</p>
          <ul>
            <li v-for="s in sols" :key="s.id">
              <router-link :to="{ path: '/solutions/' + s.id, hash: '#qa' }" class="qa-chip" :data-track="'qa:area:' + s.id"><span class="qa-swatch" :class="'tone-' + s.tone" aria-hidden="true"></span>{{ lt(s.area) }}</router-link>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import data from '@/data/solutions.json'
import IconArrow from '@/components/IconArrow.vue'
import { useLocaleText } from '@/composables/useLocaleText'
import { useAnalytics } from '@/utils/analytics'

// Home asks only the general questions and links to each solution's own; a solution page shows its area's.
// Each question lives on one page, so the FAQ structured data is never repeated (critique F18).
const props = defineProps<{ area?: string }>()
const { lt } = useLocaleText()
const { trackEvent } = useAnalytics()
const d = data as any
const qa = d.qa
const hero = d.hero
const sols = d.solutions as any[]
const shown = computed(() => (qa.items as any[]).filter((it) => it.area === (props.area || 'general')))
const contactTo = computed(() => (props.area ? { path: '/contact', query: { area: props.area } } : '/contact'))
const onToggle = (e: Event, it: any) => {
  if ((e.target as HTMLDetailsElement).open) trackEvent('qa_open', { id: it.id, area: it.area })
}
</script>

<style scoped lang="scss">
$ink: #1c2430;
$muted: #4a525c;
$paper: #fbf8f2;
$band: #e6e0d5;
$glow: #ffd2a6;
$action: #c94f12;

.qa { background: $paper; color: $ink; padding: clamp(48px, 9vw, 120px) clamp(20px, 6vw, 96px); }
.qa.is-scoped { padding-top: 0; }
.qa-inner { max-width: var(--w-max); margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); gap: clamp(32px, 5vw, 80px); align-items: start; }
.qa-side { position: sticky; top: 96px; }
.qa-title { margin: 0; color: inherit; font-size: var(--fs-h2); font-weight: 600; line-height: 1.2; text-wrap: balance; }
.is-scoped .qa-title { font-size: var(--fs-h3); }

.qa-areas { margin-top: 28px;
  ul { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; }
}
.qa-areas-title { margin: 0 0 12px; font-weight: 700; font-size: 1.05rem; }
.qa-chip {
  font: inherit; font-size: .9375rem; font-weight: 500; color: $ink; cursor: pointer;
  display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin: 0; padding: 6px 16px;
  border-radius: 999px; border: 1px solid rgba($ink, .4); background: none; text-decoration: none;
  transition: background-color .2s;
  &:hover { background: rgba($ink, .06); }
  &:focus-visible { outline: 2px solid $action; outline-offset: 2px; }
}

// Neutral band, not a second green panel: the dusk-ink panel is the page's one closing ask (design fix 2026-12-06).
.qa-more { margin-top: 28px; padding: 22px; border-radius: 16px; background: $band; color: $ink; }
.qa-more-title { margin: 0; font-weight: 700; font-size: 1.05rem; }
.qa-more-lede { margin: 6px 0 16px; line-height: 1.7; color: $muted; }
.qa-more-line { margin: 14px 0 0; line-height: 1.7; color: $muted; }
.qa-link { margin: 0; padding: 0; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; color: #b3460f; font-weight: 700; text-decoration: underline; text-underline-offset: 4px;
  &:focus-visible { outline: 2px solid $action; outline-offset: 2px; border-radius: 2px; }
}
.qa-more-row { display: flex; flex-wrap: wrap; gap: 10px; }
.qa-btn {
  font: inherit; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 20px;
  border-radius: 999px; background: $action; color: #fff; text-decoration: none;
  &:hover { background: #b3460f; }
  &:focus-visible { outline: 2px solid $ink; outline-offset: 3px; }
}
.qa-btn-ghost { background: none; border: 1.5px solid $ink; color: $ink; &:hover { background: $ink; color: $paper; } }

.qa-list { border-top: 1px solid rgba($ink, .16); }
.qa-item { border-bottom: 1px solid rgba($ink, .16); }
.qa-q {
  list-style: none; cursor: pointer; display: grid; grid-template-columns: 14px minmax(0, 1fr) 16px; gap: 14px; align-items: baseline;
  padding: 20px 4px; font-size: 1.08rem; font-weight: 600; line-height: 1.55;
  &::-webkit-details-marker { display: none; }
  &:hover .qa-q-text { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
  &:focus-visible { outline: 2px solid $action; outline-offset: 2px; border-radius: 6px; }
}
.qa-mark { align-self: center; color: $muted; transition: transform .3s cubic-bezier(.22, 1, .36, 1); }
.qa-item[open] .qa-mark { transform: rotate(45deg); }
.qa-a { margin: 0; padding: 0 4px 22px 32px; max-width: 64ch; font-size: 1rem; line-height: 1.85; color: $ink; }

// One marker colour on every question row, whichever area it belongs to; the area colours live on the solution links only.
.qa-q .qa-swatch { width: 8px; height: 8px; border-radius: 50%; justify-self: center; background: $muted; border: 0; }
.qa-swatch { flex: none; display: inline-block; width: 14px; height: 14px; border-radius: 3px; align-self: center; }
.tone-mint { background: #ffd2a6; } .tone-butter { background: #f2d37a; } .tone-salmon { background: #e7a596; } .tone-terrazzo { background: #cfc7b8; } .tone-iron { background: #0b121c; }

@media (prefers-reduced-motion: reduce) { .qa-mark, .qa-chip { transition: none; } }
@media (max-width: 900px) {
  // Phones: heading, the questions, then the ask last.
  .qa-inner { display: flex; flex-direction: column; gap: 0; }
  .qa-side { display: contents; }
  .qa-title { order: 1; }
  .qa-list { order: 2; margin-top: 24px; }
  .qa-more, .qa-more-line { order: 3; }
  .qa-more { align-self: stretch; }
}
</style>
