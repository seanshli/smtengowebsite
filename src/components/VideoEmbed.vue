<template>
  <figure class="ve">
    <div class="ve-frame">
      <iframe v-if="playing" :src="embedSrc" :title="title" class="ve-media"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <button v-else type="button" class="ve-poster" :aria-label="playText + ': ' + title" @click="play">
        <img :src="`https://i.ytimg.com/vi/${id}/hqdefault.jpg`" alt="" loading="lazy" width="480" height="360" />
        <span class="ve-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
      </button>
    </div>
    <figcaption v-if="caption" class="ve-cap">{{ caption }}</figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAnalytics } from '@/utils/analytics'

// Click-to-play YouTube: nothing from YouTube loads (no iframe, no cookies) until the
// visitor presses play; then the privacy-enhanced youtube-nocookie player starts.
const props = defineProps<{ id: string; title: string; caption?: string; track?: string }>()
const { locale } = useI18n()
const { trackEvent } = useAnalytics()
const playing = ref(false)
const PLAY: Record<string, string> = { zh: '播放影片', zhCN: '播放视频', en: 'Play video', ja: '動画を再生', fr: 'Lire la vidéo', es: 'Reproducir video' }
const playText = computed(() => PLAY[locale.value] ?? (locale.value.startsWith('zh') ? PLAY.zh : PLAY.en))
const embedSrc = computed(() => `https://www.youtube-nocookie.com/embed/${props.id}?autoplay=1&rel=0&playsinline=1`)
const play = () => {
  playing.value = true
  trackEvent('ui_click', { section: 'video', label: props.track || props.id })
}
</script>

<style scoped lang="scss">
.ve { margin: 0; }
.ve-frame { position: relative; aspect-ratio: 16 / 9; border-radius: 18px; overflow: hidden; background: #0b121c; }
.ve-media { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.ve-poster {
  position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; cursor: pointer; background: #0b121c;
  img { width: 100%; height: 100%; object-fit: cover; display: block; opacity: .88; transition: opacity .3s ease, scale .6s cubic-bezier(.16,1,.3,1); }
  &:hover img { opacity: 1; scale: 1.02; }
  &:focus-visible { outline: 3px solid #ffd2a6; outline-offset: -3px; }
}
.ve-play {
  position: absolute; left: 50%; top: 50%; translate: -50% -50%; display: grid; place-items: center;
  width: 72px; height: 72px; border-radius: 50%; background: #c94f12; color: #fff;
  box-shadow: 0 0 0 10px rgba(242, 107, 33, .22); transition: scale .3s cubic-bezier(.16,1,.3,1);
  svg { margin-left: 3px; }
}
.ve-poster:hover .ve-play { scale: 1.08; }
.ve-cap { margin: 12px 0 0; font-size: 1rem; line-height: 1.5; color: #4a525c; }
@media (prefers-reduced-motion: reduce) { .ve-poster img, .ve-play { transition: none; } }
</style>
