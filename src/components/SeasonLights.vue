<template>
  <!-- Christmas 2026 (Sean 2026-12-20): a strand of warm bulbs strung across the top of the
       dusk photo, the same lit-window idea as the hero. Decorative only, so screen readers skip it.
       It shows from SEASON.start to SEASON.end and then removes itself; nothing to take down. -->
  <div v-if="active" class="sl" aria-hidden="true">
    <svg v-for="s in strands" :key="s.id" :class="['sl-strand', `sl-${s.id}`]" :viewBox="`0 0 ${s.w} ${H}`" focusable="false">
      <path :d="s.wire" class="sl-wire" />
      <g v-for="(b, i) in s.bulbs" :key="i" :style="{ '--d': `${b.delay}s`, '--t': `${b.dur}s` }" class="sl-bulb">
        <circle :cx="b.x" :cy="b.y + 18" r="24" :fill="b.color" class="sl-halo" />
        <rect :x="b.x - 4" :y="b.y" width="8" height="8" rx="1.5" class="sl-cap" />
        <ellipse :cx="b.x" :cy="b.y + 18" rx="8" ry="11" :fill="b.color" class="sl-glass" />
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { inSeason } from '@/utils/season'

const active = ref(false)
// Client only: the prerendered shells never carry the lights, so a page cached in January stays clean.
onMounted(() => { active.value = inSeason(Date.now()) })

const H = 220
// Bulb colours are the building's own: window light, window glow and the mosaic tiles (DESIGN.md).
const COLORS = ['#ffd2a6', '#f26b21', '#f2d37a', '#e7a596', '#7fb7a4']

type Bulb = { x: number; y: number; color: string; delay: number; dur: number }

// One wire hung in `swags` loops between hooks at the top edge; bulbs hang from it at even steps.
const strand = (id: string, w: number, swags: number, perSwag: number, sag: number) => {
  const seg = w / swags
  let wire = `M 0 ${10}`
  const bulbs: Bulb[] = []
  for (let s = 0; s < swags; s++) {
    const x0 = s * seg, x1 = x0 + seg, cx = x0 + seg / 2, cy = 10 + sag * 2
    wire += ` Q ${cx} ${cy} ${x1} 10`
    for (let k = 1; k <= perSwag; k++) {
      const t = k / (perSwag + 1)
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1
      const y = (1 - t) ** 2 * 10 + 2 * (1 - t) * t * cy + t ** 2 * 10
      const n = s * perSwag + k
      // Fixed pseudo-random timing so every visit twinkles the same way (no Math.random in render).
      bulbs.push({ x, y, color: COLORS[n % COLORS.length], delay: ((n * 37) % 23) / 10, dur: 2.4 + ((n * 13) % 9) / 6 })
    }
  }
  return { id, w, wire, bulbs }
}

// Desktop: 1600 units across. Phones: 700 units, so each bulb draws about twice as large.
const strands = [strand('wide', 1600, 3, 8, 70), strand('narrow', 700, 2, 5, 60)]
</script>

<style scoped lang="scss">
.sl { position: absolute; inset: 61px 0 auto 0; z-index: 1; pointer-events: none; } // hung just under the fixed header (61px)
.sl-strand { display: block; width: 100%; height: auto; overflow: visible; }
.sl-narrow { display: none; }
.sl-wire { fill: none; stroke: #0b121c; stroke-width: 3; opacity: .9; }
.sl-cap { fill: #3a4440; }
.sl-halo { opacity: .35; filter: blur(8px); }
.sl-glass { opacity: .95; }

@media (prefers-reduced-motion: no-preference) {
  .sl-bulb { animation: sl-twinkle var(--t) ease-in-out var(--d) infinite alternate; }
}
@keyframes sl-twinkle {
  from { opacity: 1; }
  to { opacity: .45; }
}

@media (max-width: 900px) {
  // Phones: fewer, larger bulbs, hung below the fixed header.
  .sl { top: 70px; } // the phone header is 70px tall
  .sl-wide { display: none; }
  .sl-narrow { display: block; }
}
</style>
