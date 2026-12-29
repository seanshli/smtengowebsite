<template>
  <main v-if="s" ref="motionRoot" class="so" :class="'tone-' + s.tone">
    <section class="so-hero" :class="{ 'is-whole': !s.image }" aria-labelledby="so-title">
      <picture class="so-photo">
        <source type="image/webp" :srcset="`/images/building/${photo}-900.webp 900w, /images/building/${photo}-1600.webp 1600w`" sizes="100vw" />
        <img :src="`/images/building/${photo}-1600.webp`" :alt="lt(s.role) + ' · ' + lt(data.hero.sample)" width="1600" :height="s.image ? 1067 : 900" fetchpriority="high" />
      </picture>
      <div class="so-hero-inner">
        <nav class="so-crumb" aria-label="breadcrumb"><router-link to="/">enGo</router-link><span aria-hidden="true"> / </span>{{ lt(data.page.crumb) }}<span aria-hidden="true"> / </span>{{ lt(s.area) }}</nav>
        <h1 id="so-title" class="so-title">{{ lt(s.title) }}</h1>
        <p class="so-lede">{{ lt(s.lede) }}</p>
        <p class="so-meta">
          <span v-if="s.product" class="so-prod">{{ s.product }}</span>
          <span v-if="pageStatus" class="so-status">{{ lt(statusLabel[pageStatus]) }}</span>
        </p>
        <span class="so-sample">{{ lt(data.hero.sample) }}</span>
      </div>
    </section>

    <section class="so-body">
      <div class="so-points">
        <h2 class="so-h2">{{ lt(data.page.pointsTitle) }}</h2>
        <ul data-reveal-group>
          <li v-for="(p, k) in s.points" :key="k">
            <span class="so-point">{{ lt(p) }}</span>
            <span v-if="p.status !== pageStatus" class="so-tag" :class="'is-' + p.status">{{ lt(statusLabel[p.status]) }}</span>
          </li>
        </ul>
        <template v-if="s.products && s.products.length">
          <h2 class="so-h2 so-h2-sub">{{ lt(data.page.productsTitle) }}</h2>
          <p class="so-products">
            <template v-for="(pr, k) in s.products" :key="k">
              <a v-if="pr.href" :href="pr.href" target="_blank" rel="noopener" class="so-link">{{ lt(pr) }} <IconArrow external /></a>
              <router-link v-else :to="pr.to" class="so-link">{{ lt(pr) }} <IconArrow /></router-link>
            </template>
          </p>
        </template>
      </div>

      <form class="so-ask" data-reveal @submit.prevent="ask">
        <h2 class="so-h2 so-h2-ask">{{ lt(data.page.askTitle) }}</h2>
        <p>{{ lt(data.page.askLede) }}</p>
        <div class="so-ask-row">
          <button type="submit" class="so-btn">{{ lt(data.page.askAction) }}</button>
          <a href="https://lin.ee/THIUSjW" target="_blank" rel="noopener" class="so-btn so-btn-ghost" :data-track="'solution:line:' + s.id">{{ lt(data.page.line) }}</a>
        </div>
      </form>
    </section>

    <SolutionWalkthrough v-if="s.walk" :id="s.id" :walk="s.walk" :photo="photo" :sample-label="lt(data.hero.sample)" :status-label="statusLabel" :page-status="pageStatus" />

    <section v-if="s.video" class="so-video" aria-labelledby="so-video-title">
      <h2 id="so-video-title" class="so-h2">{{ lt(data.page.videoTitle) }}</h2>
      <VideoEmbed :id="s.video.id" :title="lt(s.video.title)" :caption="lt(s.video.note || s.video.title)" :track="'solution:' + s.id" />
    </section>

    <section v-if="proof.length" class="so-proof" aria-labelledby="so-proof-title">
      <h2 id="so-proof-title" class="so-h2">{{ lt(s.cases.title) }}</h2>
      <p v-if="s.cases.note" class="so-proof-note">{{ lt(s.cases.note) }}</p>
      <ul data-reveal-group>
        <li v-for="c in proof" :key="c.id">
          <router-link :to="'/cases/' + c.id" class="so-case" @click="trackEvent('case_click', { case_id: c.id, title: c.title.en })">
            <span class="so-case-photo"><img :src="c.image" alt="" width="1200" height="655" loading="lazy" decoding="async" /><span v-if="s.cases.sample" class="so-sample">{{ lt(data.hero.sample) }}</span></span>
            <strong>{{ lt(c.title) }}</strong>
          </router-link>
        </li>
      </ul>
    </section>

    <section v-if="s.guide" class="so-guide" aria-labelledby="so-guide-title">
      <h2 id="so-guide-title" class="so-h2 so-guide-h">{{ lt(s.guide.title) }}</h2>
      <p>{{ lt(s.guide.body) }}</p>
      <router-link :to="s.guide.to" class="so-link" :data-track="'solution:guide:' + s.id">{{ lt(s.guide.action) }} <IconArrow /></router-link>
    </section>

    <DeskQa :area="s.id" />

    <nav class="so-others" :aria-label="lt(data.page.others)">
      <h2 class="so-h2">{{ lt(data.page.others) }}</h2>
      <ul data-reveal-group>
        <li v-for="o in others" :key="o.id">
          <router-link :to="`/solutions/${o.id}`" class="so-other">
            <span class="so-swatch" :class="'sw-' + o.tone" aria-hidden="true"></span>
            <span><strong>{{ lt(o.area) }}</strong><span>{{ lt(o.line) }}</span></span>
          </router-link>
        </li>
      </ul>
    </nav>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import solutions from '@/data/solutions.json'
import cases from '@/data/cases.json'
import IconArrow from '@/components/IconArrow.vue'
import DeskQa from '@/components/DeskQa.vue'
import VideoEmbed from '@/components/VideoEmbed.vue'
import SolutionWalkthrough from '@/components/SolutionWalkthrough.vue'
import { useLocaleText } from '@/composables/useLocaleText'
import { useAnalytics } from '@/utils/analytics'
import { useEditorialMotion } from '@/composables/useEditorialMotion'

const data = solutions as any
const route = useRoute()
const router = useRouter()
const { lt } = useLocaleText()
const { trackEvent } = useAnalytics()
const motionRoot = ref<HTMLElement | null>(null)
useEditorialMotion(motionRoot)
const statusLabel = data.statusLabel as Record<string, any>
const s = computed(() => (data.solutions as any[]).find((x) => x.id === route.params.id))
// The page's status is stated once, in the hero; a line carries its own pill only when it
// differs (critique F10, 2026-12-20: 「接受試點」 on all five Care lines read as noise).
// Pages without a status of their own take the one their lines share, so 已在用 still shows.
const pageStatus = computed<string | null>(() => {
  if (!s.value) return null
  if (s.value.status) return s.value.status
  const all = new Set((s.value.points || []).map((p: any) => p.status))
  return all.size === 1 ? [...all][0] as string : null
})
// Integration has no floor of its own: it is the whole building, so it uses the facade.
const photo = computed(() => (s.value && s.value.image) || 'hero-building-dusk')
const others = computed(() => (data.solutions as any[]).filter((x) => x.id !== route.params.id))
// Real projects for this solution, in the order solutions.json lists them (critique F19/F20).
const proof = computed(() => ((s.value?.cases?.ids || []) as number[]).map((id) => (cases as any[]).find((c) => c.id === id)).filter(Boolean))
const ask = () => {
  if (!s.value) return
  trackEvent('cta_click', { location: 'solution:ask', area: s.value.id })
  router.push({ path: '/contact', query: { area: s.value.id } })
}
</script>

<style scoped lang="scss">
$ink: #1c2430;
$muted: #4a525c;
$paper: #fbf8f2;
$terrazzo: #e6e0d5;
$light: #f26b21;
$sky: #0b121c;

.so { background: $paper; color: $ink; }
.so-hero { position: relative; min-height: min(78svh, 760px); display: grid; align-items: end; color: #fff; background: $sky; overflow: clip; isolation: isolate;
  &.is-whole .so-photo img { object-position: 60% 40%; }
}
.so-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
.so-hero::after { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgba($sky, .30) 0%, rgba($sky, .62) 34%, rgba($sky, .88) 70%, rgba($sky, .94) 100%); }
// No position here: the 示意圖 chip anchors to the hero itself (bottom-left), clear of the chat button.
.so-hero-inner { width: 100%; max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding: clamp(28px, 5vw, 72px) var(--w-gutter) clamp(56px, 6vw, 88px); }
.so-crumb { display: flex; flex-wrap: wrap; align-items: center; gap: 0 .4em; min-height: 44px; font-size: .9375rem; color: #fff; a { display: inline-flex; align-items: center; min-height: 44px; color: inherit; padding: 0; margin: 0; } }
.so-title { margin: 12px 0 0; color: inherit; font-size: var(--fs-h1); font-weight: 600; line-height: 1.16; letter-spacing: -.02em; white-space: pre-line; text-wrap: balance; }
.so-lede { margin: 18px 0 0; max-width: 40em; font-size: clamp(1rem, 1.3vw, 1.15rem); line-height: 1.75; color: rgba(#fff, .9); }
.so-meta { display: flex; gap: 10px; align-items: center; margin: 18px 0 0; }
.so-prod { font-weight: 700; color: #ffd2a6; }
.so-status { font-size: .8125rem; font-weight: 700; padding: 2px 10px; border-radius: 999px; border: 1px solid #ffd2a6; color: #ffd2a6; }
.so-sample { position: absolute; left: 12px; bottom: 10px; padding: 2px 8px; border-radius: 999px; background: rgba(0, 0, 0, .55); font-size: .8125rem; color: #fff; }

.so-body { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding: clamp(48px, 7vw, 96px) var(--w-gutter); display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.so-h2 { margin: 0 0 18px; color: inherit; font-size: var(--fs-h2); font-weight: 600; line-height: 1.2; }
.so-h2-sub { margin-top: 36px; font-size: var(--fs-h3); line-height: 1.25; }
.so-points ul { list-style: none; margin: 0; padding: 0; }
.so-points li { position: relative; display: flex; justify-content: space-between; gap: 16px; align-items: baseline; padding: 16px 0; border-top: 1px solid rgba($ink, .14); font-size: 1.05rem; line-height: 1.6; font-weight: 500; }
.so-tag { flex: none; font-size: .8125rem; font-weight: 700; padding: 1px 9px; border-radius: 999px; border: 1px solid $muted; color: $muted; white-space: nowrap;
  &.is-live { background: #ffd2a6; border-color: #ffd2a6; color: $ink; }
}
.so-products { display: flex; flex-wrap: wrap; gap: 18px; margin: 0; }
.so-link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; color: #a6400d; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
.so-ask { padding: 24px; border-radius: 16px; background: #0b121c; color: $paper;
  p { margin: 0 0 18px; line-height: 1.7; color: rgba($paper, .88); }
}
.so-h2-ask { color: $paper; font-size: var(--fs-h3); line-height: 1.25; }
.so-ask-row { display: flex; flex-wrap: wrap; gap: 10px; }
.so-btn { font: inherit; font-weight: 700; display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border-radius: 999px; border: 0; background: #c94f12; color: #fff; cursor: pointer; text-decoration: none;
  &:hover { background: #a6400d; }
  &:focus-visible { outline: 2px solid #ffd2a6; outline-offset: 3px; }
}
.so-btn-ghost { background: none; border: 1.5px solid #ffd2a6; color: #ffd2a6; &:hover { background: rgba(#ffd2a6, .12); } }

.so-video { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding: 0 var(--w-gutter) clamp(48px, 7vw, 96px);
  :deep(.ve) { max-width: 960px; }
}

// The walkthrough is a white band; whatever follows it (video, projects or questions) needs its own top space.
.so > .sw + * { padding-top: clamp(48px, 7vw, 96px); }
.so-proof { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding: 0 var(--w-gutter) clamp(48px, 7vw, 96px);
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(20px, 3vw, 40px); }
}
.so-proof-note { margin: -6px 0 24px; max-width: 46em; line-height: 1.75; color: $muted; }
.so-case { display: block; margin: 0; padding: 0; color: $ink; text-decoration: none;
  strong { display: block; margin-top: 14px; font-size: 1.05rem; font-weight: 600; line-height: 1.5; }
  &:hover strong { text-decoration: underline; text-underline-offset: 4px; }
  &:focus-visible { outline: 2px solid #c94f12; outline-offset: 4px; border-radius: 16px; }
}
.so-case-photo { position: relative; display: block; overflow: hidden; border-radius: 16px; background: $terrazzo;
  img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; }
}

.so-guide { max-width: var(--w-max); width: calc(100% - 2 * var(--w-gutter)); margin: 0 auto clamp(48px, 7vw, 96px); padding: clamp(24px, 3vw, 40px); border-radius: 16px; background: $terrazzo;
  p { margin: 0 0 10px; max-width: 46em; line-height: 1.75; color: $muted; }
}
.so-guide-h { margin-bottom: 10px; font-size: var(--fs-h3); line-height: 1.3; }

.so-others { background: $terrazzo; padding: clamp(40px, 6vw, 72px) clamp(20px, 6vw, 96px);
  > * { max-width: var(--w-max); margin-left: auto; margin-right: auto; }
  ul { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0 32px; }
}
.so-other { display: flex; gap: 14px; align-items: flex-start; padding: 16px 0; border-top: 1px solid rgba($ink, .18); color: $ink; text-decoration: none;
  strong { display: block; font-size: 1.05rem; } span span { font-size: .92rem; line-height: 1.55; color: $muted; }
  &:hover strong { text-decoration: underline; text-underline-offset: 4px; }
}
.so-swatch { flex: none; width: 14px; height: 14px; border-radius: 3px; margin-top: 5px; }
.sw-mint { background: #ffd2a6; } .sw-butter { background: #f2d37a; } .sw-salmon { background: #e7a596; } .sw-terrazzo { background: #cfc7b8; } .sw-iron { background: #0b121c; }

.so-swatch { transition: scale .3s cubic-bezier(.16,1,.3,1), box-shadow .3s; }
.so-other:hover .so-swatch { scale: 1.35; box-shadow: 0 0 0 5px rgba($light, .16); }

@media (max-width: 900px) { .so-body { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .so-proof ul { grid-template-columns: 1fr; } }

// ─── motion: the same "lights on at dusk" as the home hero ─────────────────────
// The photo brightens out of dusk while the copy rises; scrolling away pushes the photo
// back. Each point's hairline is lit once in orange as it scrolls in, then fades to the
// normal rule. Reduced motion: none of this runs, the page is simply there.
@media (prefers-reduced-motion: no-preference) {
  .so-photo img { animation: so-dusk 1.6s cubic-bezier(.16,1,.3,1) both; }
  .so-crumb, .so-title, .so-lede, .so-meta { animation: so-rise .8s cubic-bezier(.16,1,.3,1) both; }
  .so-crumb { animation-delay: .15s; } .so-title { animation-delay: .3s; } .so-lede { animation-delay: .45s; } .so-meta { animation-delay: .6s; }
  @supports (animation-timeline: view()) {
    .so-photo img {
      animation: so-dusk 1.6s cubic-bezier(.16,1,.3,1) both, so-depth linear both;
      animation-timeline: auto, view(); animation-range: normal, exit 0% exit 100%;
    }
    .so-points li::before {
      content: ''; position: absolute; left: 0; right: 0; top: -1px; height: 2px; background: $light;
      transform-origin: left; pointer-events: none;
      animation: so-line linear both; animation-timeline: view(); animation-range: entry 0% cover 45%;
    }
  }
}
@keyframes so-dusk { from { filter: brightness(.45) saturate(.7); scale: 1.08; } }
@keyframes so-rise { from { opacity: 0; transform: translateY(22px); } }
@keyframes so-depth { to { transform: translateY(16%); } }
@keyframes so-line { 0% { transform: scaleX(0); opacity: 1; } 60% { transform: scaleX(1); opacity: 1; } 100% { transform: scaleX(1); opacity: 0; } }
</style>
