<template>
  <!-- "A day with it" (solutions depth, 2026-12-24): one role's real workflow, step by step.
       Wide screens: the screen sits still on the left and changes as each step scrolls to the
       middle. Narrow screens: a step with a real screen carries it above the words; the 示意 photograph shows
       once, on the first step without a screen, so it does not repeat down the page. Screens are
       real product screens; steps without one fall back to the solution's 示意 photograph. -->
  <section class="sw" :aria-labelledby="'sw-title-' + id">
    <div class="sw-inner">
      <header class="sw-head">
        <h2 :id="'sw-title-' + id" class="sw-title">{{ lt(walk.title) }}</h2>
        <p v-if="walk.lede" class="sw-lede">{{ lt(walk.lede) }}</p>
      </header>

      <div class="sw-grid">
        <div class="sw-stage" aria-hidden="true">
          <div class="sw-frame" :class="'is-' + (walk.device || 'photo')">
            <template v-for="(st, i) in walk.steps" :key="'m-' + i">
              <img
                :src="st.screen || photoSrc"
                alt=""
                class="sw-shot"
                :class="{ 'is-active': i === active, 'is-photo': !st.screen }"
                loading="lazy"
                decoding="async"
              />
            </template>
            <span v-if="!walk.steps[active]?.screen" class="sw-sample">{{ sampleLabel }}</span>
          </div>
        </div>

        <ol class="sw-steps" :style="{ '--sw-progress': progress }">
          <li v-for="(st, i) in walk.steps" :key="i" ref="stepEls" class="sw-step" :class="{ 'is-active': i === active }" :data-i="i">
            <figure v-if="st.screen || i === firstPhoto" class="sw-inline" :class="'is-' + (st.screen ? walk.device || 'photo' : 'photo')">
              <img :src="st.screen || photoSrc" :alt="st.screen ? lt(st.title) : sampleLabel" loading="lazy" decoding="async" />
              <figcaption v-if="!st.screen" class="sw-sample">{{ sampleLabel }}</figcaption>
            </figure>
            <h3 class="sw-step-title">
              {{ lt(st.title) }}
              <span v-if="showTag(st.status)" class="sw-tag" :class="'is-' + st.status">{{ lt(statusLabel[st.status as string]) }}</span>
            </h3>
            <p class="sw-step-body">{{ lt(st.body) }}</p>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLocaleText } from '@/composables/useLocaleText'

interface Step { title: any; body: any; screen?: string; status?: string }
const props = defineProps<{
  id: string
  walk: { title: any; lede?: any; device?: 'tablet' | 'phone' | 'desktop'; steps: Step[] }
  photo: string
  sampleLabel: string
  statusLabel: Record<string, any>
  pageStatus: string | null
}>()

const { lt } = useLocaleText()
const active = ref(0)
const stepEls = ref<HTMLElement[]>([])
const photoSrc = computed(() => `/images/building/${props.photo}-900.webp`)
const progress = computed(() => (props.walk.steps.length > 1 ? active.value / (props.walk.steps.length - 1) : 1))

// A step names its status only when it differs from the page's; on a page with no status of
// its own (mixed lines) 已在用 is the default and goes unsaid, so only pilot / trial steps are marked.
const showTag = (st?: string) => !!st && st !== props.pageStatus && !(props.pageStatus === null && st === 'live')

const firstPhoto = computed(() => props.walk.steps.findIndex((st) => !st.screen))

let io: IntersectionObserver | null = null
onMounted(() => {
  if (!('IntersectionObserver' in window)) return
  // the step whose middle crosses the middle band of the viewport is the active one
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) active.value = Number((e.target as HTMLElement).dataset.i)
    },
    { rootMargin: '-45% 0px -45% 0px' }
  )
  stepEls.value.forEach((el) => io!.observe(el))
})
onBeforeUnmount(() => io?.disconnect())
</script>

<style scoped lang="scss">
$ink: #1c2430;
$muted: #4a525c;
$light: #f26b21;
$sky: #0b121c;

.sw { background: #fff; padding: clamp(56px, 8vw, 112px) 0; }
.sw-inner { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding: 0 var(--w-gutter); }
.sw-head { max-width: 40em; margin-bottom: clamp(32px, 5vw, 64px); }
.sw-title { margin: 0; color: $ink; font-size: var(--fs-h2); font-weight: 600; line-height: 1.2; letter-spacing: -.015em; }
.sw-lede { margin: 14px 0 0; font-size: 1.05rem; line-height: 1.75; color: $muted; }

.sw-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: clamp(32px, 6vw, 96px); align-items: start; }

// ── the still screen (wide only) ──
.sw-stage { position: sticky; top: 112px; }
.sw-frame { position: relative; overflow: hidden; background: $sky; box-shadow: rgba(0, 0, 0, .22) 3px 5px 30px 0;
  &.is-tablet { aspect-ratio: 5 / 3; border-radius: 22px; border: 10px solid $sky; }
  &.is-desktop { aspect-ratio: 16 / 10; border-radius: 14px; border: 8px solid $sky; }
  &.is-phone { aspect-ratio: 9 / 19.5; max-width: 320px; margin: 0 auto; border-radius: 40px; border: 10px solid $sky; }
  &.is-photo { aspect-ratio: 4 / 3; border-radius: 18px; }
}
.sw-shot { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top center; opacity: 0; transform: scale(1.03); transition: opacity .5s ease, transform .9s cubic-bezier(.16, 1, .3, 1);
  &.is-photo { object-position: center; filter: brightness(.9); }
  &.is-active { opacity: 1; transform: none; }
}
.sw-sample { position: absolute; left: 12px; bottom: 10px; padding: 2px 8px; border-radius: 999px; background: rgba(0, 0, 0, .55); font-size: .8125rem; color: #fff; }

// ── the steps ──
.sw-steps { position: relative; list-style: none; margin: 0; padding: 0 0 0 28px;
  // the rail: a hairline with an orange fill that follows the active step
  &::before, &::after { content: ''; position: absolute; left: 0; top: 8px; bottom: 8px; width: 2px; border-radius: 2px; }
  &::before { background: rgba($ink, .12); }
  &::after { background: $light; transform-origin: top; transform: scaleY(var(--sw-progress)); transition: transform .6s cubic-bezier(.16, 1, .3, 1); }
}
.sw-step { position: relative; min-height: 46vh; padding: 8px 0 48px; opacity: .42; transition: opacity .45s ease;
  &::before { content: ''; position: absolute; left: -33px; top: 14px; width: 12px; height: 12px; border-radius: 50%; background: #fff; border: 2px solid rgba($ink, .25); transition: background .3s, border-color .3s, box-shadow .3s; }
  &.is-active { opacity: 1;
    &::before { background: $light; border-color: $light; box-shadow: 0 0 0 6px rgba($light, .16); }
  }
  &:last-child { min-height: 0; padding-bottom: 0; }
}
.sw-step-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin: 0; color: $ink; font-size: var(--fs-h3); font-weight: 600; line-height: 1.3; }
.sw-step-body { margin: 12px 0 0; max-width: 34em; font-size: 1.05rem; line-height: 1.8; color: $muted; }
.sw-tag { font-size: .8125rem; font-weight: 700; padding: 1px 9px; border-radius: 999px; border: 1px solid $muted; color: $muted; white-space: nowrap; }

.sw-inline { display: none; }

@media (max-width: 900px) {
  .sw-grid { grid-template-columns: 1fr; }
  .sw-stage { display: none; }
  .sw-steps { padding-left: 0; &::before, &::after { display: none; } }
  .sw-step { min-height: 0; opacity: 1; padding-bottom: 40px; &::before { display: none; } }
  .sw-inline { display: block; position: relative; margin: 0 0 16px; overflow: hidden; background: $sky;
    img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top center; }
    &.is-tablet { aspect-ratio: 5 / 3; border-radius: 16px; border: 6px solid $sky; }
    &.is-desktop { aspect-ratio: 16 / 10; border-radius: 12px; border: 6px solid $sky; }
    &.is-phone { aspect-ratio: 9 / 16; max-width: 260px; border-radius: 28px; border: 8px solid $sky; }
    &.is-photo { aspect-ratio: 16 / 10; border-radius: 14px; img { object-position: center; } }
  }
}

@media (prefers-reduced-motion: reduce) {
  .sw-shot, .sw-step, .sw-step::before, .sw-steps::after { transition: none; }
}
</style>
