<template>
  <section class="sr" aria-labelledby="sr-title">
    <h2 id="sr-title" class="sr-title">{{ lt(hero.roomsTitle) }}</h2>
    <article v-for="(s, i) in rooms" :key="s.id" class="sr-room" :class="{ 'is-flip': i % 2 === 1 }">
      <figure class="sr-photo">
        <picture>
          <source type="image/webp" :srcset="`/images/building/${s.image}-900.webp 900w, /images/building/${s.image}-1600.webp 1600w`" sizes="(max-width: 900px) 100vw, 52vw" />
          <img :src="`/images/building/${s.image}-1600.webp`" :alt="lt(s.role) + ' · ' + lt(hero.sample)" width="1600" height="1067" loading="lazy" />
        </picture>
        <figcaption>{{ lt(hero.sample) }}</figcaption>
      </figure>
      <div class="sr-text">
        <h3 class="sr-h">{{ lt(s.title) }}</h3>
        <p class="sr-who"><span class="sr-swatch" :class="'tone-' + s.tone" aria-hidden="true"></span>{{ lt(s.role) }} · {{ s.product }}</p>
        <ul class="sr-points">
          <li v-for="(p, k) in s.points.slice(0, 3)" :key="k">
            <span>{{ lt(p) }}</span>
            <em v-if="p.status !== 'live'" class="sr-tag">{{ lt(statusLabel[p.status]) }}</em>
          </li>
        </ul>
        <router-link :to="`/solutions/${s.id}`" class="sr-go" :data-track="'home:room:' + s.id">{{ lt(more) }} <IconArrow /></router-link>
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import data from '@/data/solutions.json'
import IconArrow from '@/components/IconArrow.vue'
import { useLocaleText } from '@/composables/useLocaleText'

const { lt } = useLocaleText()
const hero = data.hero
const statusLabel = data.statusLabel as Record<string, any>
const rooms = computed(() => (data.solutions as any[]).filter((s) => s.image))
const more = (data as any).roomsMore
</script>

<style scoped lang="scss">
$ink: #1c2430;
$muted: #4a525c;
$paper: #fbf8f2;
$light: #f26b21;

.sr { background: $paper; color: $ink; padding: clamp(48px, 9vw, 120px) clamp(20px, 6vw, 96px); }
.sr-title { color: inherit; margin: 0 auto clamp(40px, 6vw, 72px); max-width: var(--w-max); font-size: var(--fs-h2); font-weight: 600; line-height: 1.2; text-wrap: balance; }
.sr-room {
  display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 72px);
  align-items: center; max-width: var(--w-max); margin: 0 auto;
  & + & { margin-top: clamp(40px, 8vw, 112px); }
  &.is-flip { grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); .sr-photo { order: 2; } }
}
.sr-photo { position: relative; margin: 0; border-radius: 20px; overflow: clip; box-shadow: 0 24px 48px -18px rgba(28, 36, 48, .45);
  // Dusk ink behind the photo: while the room opens on scroll it reads as a dark window frame.
  background: #0b121c;
  picture { display: block; }
  img { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; }
  figcaption { position: absolute; left: 12px; bottom: 10px; padding: 2px 8px; border-radius: 999px; background: rgba(0, 0, 0, .55); font-size: .8125rem; color: #fff; }
}
.sr-h { margin: 0; color: inherit; font-size: var(--fs-h3); line-height: 1.3; font-weight: 600; white-space: pre-line; text-wrap: balance; }
.sr-who { display: flex; align-items: center; gap: 10px; margin: 14px 0 0; font-size: .95rem; font-weight: 600; color: $muted; }
.sr-swatch { width: 14px; height: 14px; border-radius: 3px; }
.tone-mint { background: #ffd2a6; } .tone-butter { background: #f2d37a; } .tone-salmon { background: #e7a596; } .tone-terrazzo { background: #cfc7b8; } .tone-iron { background: #0b121c; }
.sr-points { list-style: none; margin: 22px 0 26px; padding: 0; display: grid; gap: 12px;
  li { display: flex; gap: 12px; align-items: baseline; font-size: 1.05rem; line-height: 1.6; font-weight: 500; }
  li::before { content: ''; flex: none; width: 8px; height: 8px; border-radius: 50%; background: $light; transform: translateY(-2px); }
}
.sr-tag { font-style: normal; font-size: .8125rem; font-weight: 700; white-space: nowrap; padding: 1px 8px; border-radius: 999px; border: 1px solid $muted; color: $muted; }
.sr-go { display: inline-flex; gap: 8px; align-items: center; min-height: 44px; padding: 0 20px; border-radius: 999px; border: 1.5px solid $ink; color: $ink; font-weight: 700; text-decoration: none;
  transition: background-color .25s, color .25s;
  &:hover { background: $ink; color: $paper; }
  &:focus-visible { outline: 2px solid #c94f12; outline-offset: 3px; }
}
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    // Open the window: the room grows out of a lit window-sized opening as it scrolls in.
    .sr-photo picture { animation: sr-open linear both; animation-timeline: view(); animation-range: entry 5% cover 42%; }
    .sr-photo img { animation: sr-settle linear both; animation-timeline: view(); animation-range: entry 0% cover 50%; }
  }
}
@media (prefers-reduced-motion: reduce) { .sr-go { transition: none; } }
@keyframes sr-open { from { clip-path: inset(30% 36% round 10px); filter: brightness(1.35); } to { clip-path: inset(0 round 0); filter: none; } }
@keyframes sr-settle { from { transform: scale(1.08); } to { transform: scale(1); } }
@media (max-width: 900px) {
  .sr-room, .sr-room.is-flip { grid-template-columns: 1fr; .sr-photo { order: 0; } }
}
</style>
