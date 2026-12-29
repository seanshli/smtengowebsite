<template>
  <!-- Buyer guide: written for a committee that is still comparing vendors. Reads top to bottom, prints on paper. -->
  <main class="gd">
    <header class="gd-head">
      <nav class="gd-crumb" aria-label="breadcrumb"><router-link to="/">enGo</router-link><span aria-hidden="true"> / </span>{{ lt(g.crumb) }}</nav>
      <h1 class="gd-title">{{ lt(g.title) }}</h1>
      <p class="gd-lede">{{ lt(g.lede) }}</p>
      <button type="button" class="gd-print" data-track="guide:print:community-system" @click="print">{{ lt(g.print) }}</button>
    </header>

    <div class="gd-body">
      <nav class="gd-index" aria-labelledby="gd-index-title">
        <p id="gd-index-title" class="gd-index-title">{{ lt(g.indexTitle) }}</p>
        <ol>
          <li v-for="c in g.checks" :key="c.id"><a :href="'#' + c.id">{{ lt(c.short) }}</a></li>
        </ol>
      </nav>

      <div class="gd-main">
        <section v-for="c in g.checks" :id="c.id" :key="c.id" class="gd-check" :aria-labelledby="c.id + '-title'">
          <h2 :id="c.id + '-title'" class="gd-h2">{{ lt(c.title) }}</h2>
          <p class="gd-text">{{ lt(c.body) }}</p>
          <div class="gd-ask">
            <p class="gd-ask-label">{{ lt(g.askLabel) }}</p>
            <ul>
              <li v-for="q in lt(c.ask)" :key="q">{{ q }}</li>
            </ul>
          </div>
          <p v-if="c.law" class="gd-law">{{ lt(g.sourceLabel) }}<a v-for="l in c.law" :key="l.href" :href="l.href" target="_blank" rel="noopener">{{ lt(l.label) }}</a></p>
        </section>

        <section class="gd-check" aria-labelledby="gd-start-title">
          <h2 id="gd-start-title" class="gd-h2">{{ lt(g.start.title) }}</h2>
          <ol class="gd-steps">
            <li v-for="t in lt(g.start.steps)" :key="t">{{ t }}</li>
          </ol>
        </section>

        <section class="gd-engo" aria-labelledby="gd-engo-title">
          <h2 id="gd-engo-title" class="gd-h2">{{ lt(g.engo.title) }}</h2>
          <p>{{ lt(g.engo.body) }}</p>
          <div class="gd-row">
            <router-link :to="{ path: '/contact', query: { area: 'building' } }" class="gd-btn" data-track="guide:contact:community-system">{{ lt(g.engo.contact) }}</router-link>
            <router-link to="/solutions/building" class="gd-btn gd-btn-ghost">{{ lt(g.engo.more) }}</router-link>
          </div>
        </section>

        <footer class="gd-foot">
          <p>{{ lt(g.note) }}</p>
          <p>{{ lt(g.edition) }}</p>
        </footer>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import guide from '@/data/guide-community-system.json'
import { useLocaleText } from '@/composables/useLocaleText'

const g = guide as any
const { lt } = useLocaleText()
const print = () => window.print()
</script>

<style scoped lang="scss">
$ink: #1c2430;
$muted: #4a525c;
$paper: #fbf8f2;
$band: #e6e0d5;
$sky: #0b121c;
$action: #c94f12;
$link: #b3460f;
$glow: #ffd2a6;

.gd { background: $paper; color: $ink; padding-bottom: clamp(56px, 8vw, 112px); }
.gd-head, .gd-body { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding-left: var(--w-gutter); padding-right: var(--w-gutter); }
.gd-head { padding-top: clamp(40px, 5vw, 72px); padding-bottom: clamp(36px, 5vw, 64px); }
.gd-crumb { display: flex; flex-wrap: wrap; align-items: center; gap: 0 .4em; min-height: 44px; font-size: .9375rem; color: $muted;
  a { display: inline-flex; align-items: center; min-height: 44px; margin: 0; padding: 0; color: inherit; }
}
.gd-title { margin: 12px 0 0; max-width: 18em; color: inherit; font-size: var(--fs-h1); font-weight: 600; line-height: 1.16; letter-spacing: -.02em; white-space: pre-line; text-wrap: balance; }
.gd-lede { margin: 20px 0 0; max-width: 40em; font-size: clamp(1rem, 1.3vw, 1.15rem); line-height: 1.8; color: $muted; }
.gd-print { margin: 24px 0 0; min-height: 44px; padding: 0 22px; border: 1.5px solid $ink; border-radius: 999px; background: none; color: $ink; font: inherit; font-weight: 700; cursor: pointer;
  &:hover { background: $ink; color: $paper; }
  &:focus-visible { outline: 2px solid $action; outline-offset: 3px; }
}

.gd-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2.6fr); gap: clamp(32px, 5vw, 80px); align-items: start; }
.gd-index { position: sticky; top: 96px;
  ol { margin: 0; padding: 0 0 0 1.4em; list-style: decimal; }
  li { padding-left: 4px; line-height: 1.5; color: $muted; }
  a { display: flex; align-items: center; min-height: 44px; margin: 0; padding: 0; color: $ink; text-decoration: none;
    &:hover { text-decoration: underline; text-underline-offset: 4px; }
    &:focus-visible { outline: 2px solid $action; outline-offset: 2px; border-radius: 4px; }
  }
  li::marker { font-variant-numeric: tabular-nums; }
}
.gd-index-title { margin: 0 0 8px; font-weight: 700; }

.gd-check { scroll-margin-top: 96px; padding: 0 0 clamp(36px, 4.5vw, 60px); }
.gd-h2 { margin: 0 0 12px; color: inherit; font-size: clamp(1.35rem, 2vw, 1.75rem); font-weight: 600; line-height: 1.35; letter-spacing: -.01em; text-wrap: balance; }
// The seven questions are numbered so a meeting can refer to "question 3", on screen and on paper.
.gd-main { counter-reset: q; }
.gd-check[id] { counter-increment: q; .gd-h2::before { content: counter(q) '. '; } }
.gd-text { margin: 0; max-width: 40em; font-size: 1.0625rem; line-height: 1.85; }
.gd-ask { margin: 18px 0 0; max-width: 42.5em; padding: 18px 22px; border-radius: 14px; background: $band;
  ul { margin: 0; padding: 0 0 0 1.2em; list-style: disc; }
  li { padding: 3px 0; line-height: 1.7; }
}
.gd-ask-label { margin: 0 0 6px; font-weight: 700; }
.gd-law { display: flex; flex-wrap: wrap; align-items: center; gap: 0 14px; margin: 8px 0 0; font-size: .9375rem; color: $muted;
  a { display: inline-flex; align-items: center; min-height: 44px; margin: 0; padding: 0; color: $link; text-decoration: underline; text-underline-offset: 4px; }
}
.gd-steps { list-style: decimal; margin: 0; padding: 0 0 0 1.4em; max-width: 40em; font-size: 1.0625rem; line-height: 1.85; li { padding: 4px 0 4px 4px; } }

.gd-engo { padding: clamp(24px, 3.4vw, 40px); border-radius: 16px; background: $sky; color: $paper;
  > p { margin: 0; max-width: 40em; line-height: 1.85; color: rgba($paper, .9); }
}
.gd-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
.gd-btn { display: inline-flex; align-items: center; min-height: 44px; margin: 0; padding: 0 22px; border-radius: 999px; background: $action; color: #fff; font-weight: 700; text-decoration: none;
  &:hover { background: $link; }
  &:focus-visible { outline: 2px solid $glow; outline-offset: 3px; }
}
.gd-btn-ghost { background: none; border: 1.5px solid $glow; color: $glow; &:hover { background: rgba($glow, .12); } }
.gd-foot { margin-top: 28px; font-size: .875rem; line-height: 1.7; color: $muted; p { margin: 0 0 4px; } }

@media (max-width: 900px) {
  .gd-body { grid-template-columns: 1fr; }
  .gd-index { position: static;
    ol { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; }
  }
}
@media print {
  .gd { padding: 0; background: none; color: #000; }
  .gd-print, .gd-index, .gd-row, .gd-crumb { display: none; }
  .gd-head, .gd-body { padding: 0; }
  .gd-head { padding-bottom: 16pt; }
  .gd-body { display: block; }
  .gd-title { font-size: 20pt; }
  .gd-h2 { font-size: 13pt; margin-bottom: 4pt; break-after: avoid; }
  .gd-lede, .gd-text, .gd-steps, .gd-ask, .gd-engo > p { font-size: 10.5pt; line-height: 1.6; color: #000; }
  .gd-check { padding-bottom: 12pt; break-inside: avoid; }
  .gd-ask { margin-top: 6pt; padding: 6pt 0 0; background: none; }
  .gd-law a { min-height: 0; color: #000; }
  .gd-engo { padding: 0; background: none; color: #000; break-inside: avoid; }
  .gd-foot p:last-child::after { content: ' · www.smtengo.com/guides/choosing-community-system'; }
}
</style>

<!-- Global on purpose: the site header, footer, chat button and cookie notice are not part of the printed checklist. -->
<style lang="scss">
@media print {
  body:has(.gd) :is(.header, .ed-footer, .chatbot-container, .cookie-container) { display: none !important; }
  html:has(.gd), body:has(.gd), body:has(.gd) #app { background: none !important; }
}
</style>
