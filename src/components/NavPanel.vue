<template>
  <!-- A header menu with a picture (about facelift 2026-12-24): a dusk-ink panel, the links on the
       left, a photograph of the hovered or focused page on the right. Opens on hover and on keyboard
       focus; Esc or a click on a link closes it until the pointer or focus leaves. -->
  <div
    class="dropdown np-host"
    :class="{ 'is-dismissed': dismissed }"
    @mouseenter="place"
    @focusin="place"
    @mouseleave="dismissed = false"
    @focusout="onFocusOut"
    @keydown.esc="dismiss"
  >
    <router-link :to="trigger.to" class="dropdown-trigger" :data-track="trigger.track">{{ trigger.label }}</router-link>
    <div class="dropdown-content np" :style="{ '--np-x': shift + 'px' }">
      <ul class="np-list">
        <li v-for="(it, i) in items" :key="it.to" :style="{ '--i': i }">
          <router-link
            :to="it.to"
            class="np-link"
            :class="{ 'is-active': i === active }"
            @mouseenter="active = i"
            @focus="active = i"
            @click="dismiss"
          >
            <span class="np-title">{{ it.title }}</span>
            <span v-if="it.lead" class="np-lead">{{ it.lead }}</span>
          </router-link>
        </li>
      </ul>
      <div class="np-preview" aria-hidden="true">
        <div v-for="(it, i) in items" :key="'p-' + it.to" class="np-plate" :class="{ 'is-active': i === active }">
          <div v-if="it.portraits" class="np-portraits">
            <img v-for="p in it.portraits" :key="p" :src="p" alt="" loading="lazy" decoding="async" />
          </div>
          <img v-else :src="it.image.src" :srcset="it.image.srcset" sizes="300px" alt="" loading="lazy" decoding="async" />
          <span v-if="it.image.sample" class="np-sample">{{ sampleLabel }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, type PropType } from 'vue'
import type { ChapterImage } from '@/data/aboutChapters'

export interface NavPanelItem {
  to: string
  title: string
  lead?: string
  image: ChapterImage
  portraits?: string[]
}

export default defineComponent({
  name: 'NavPanel',
  props: {
    trigger: { type: Object as PropType<{ to: string; label: string; track?: string }>, required: true },
    items: { type: Array as PropType<NavPanelItem[]>, required: true },
    sampleLabel: { type: String, required: true }
  },
  setup() {
    const active = ref(0)
    const dismissed = ref(false)
    // Keep the panel inside the window: it hangs from the trigger's left edge and slides left
    // when that would run past the right edge (解決方案 sits further right than 關於 enGo).
    const shift = ref(-28)
    const place = (e: Event) => {
      const host = e.currentTarget as HTMLElement
      const vw = document.documentElement.clientWidth
      const w = Math.min(720, vw - 48)
      const left = host.getBoundingClientRect().left
      shift.value = Math.min(-28, vw - 24 - w - left)
    }
    const dismiss = () => {
      dismissed.value = true
      const el = document.activeElement as HTMLElement | null
      if (el && el.closest('.np-host')) el.blur()
    }
    const onFocusOut = (e: FocusEvent) => {
      const host = e.currentTarget as HTMLElement
      if (!host.contains(e.relatedTarget as Node | null)) dismissed.value = false
    }
    return { active, dismissed, dismiss, onFocusOut, shift, place }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';
@import '../css/utils/world';

// The panel replaces the generic white dropdown box for this menu only.
.dropdown-content.np {
  left: var(--np-x, -28px);
  transform: none;
  width: min(720px, calc(100vw - 48px));
  min-width: 0;
  padding: 10px;
  border: 0;
  border-radius: 20px;
  background: $w-dark;
  box-shadow: 0 24px 60px rgba(11, 18, 28, 0.35);
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 10px;
  animation: np-open 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.np-host:hover .dropdown-content.np,
.np-host:focus-within .dropdown-content.np {
  display: grid;
}

.np-host.is-dismissed .dropdown-content.np {
  display: none;
}

.np-list {
  list-style: none;
  margin: 0;
  padding: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;

  li {
    animation: np-item 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
    animation-delay: calc(var(--i) * 45ms + 90ms);
  }
}

// The global `.dropdown-content a` rule is written for the white box; restate every property here.
.dropdown-content.np .np-link {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 64px;
  justify-content: center;
  padding: 10px 18px 10px 22px;
  border-radius: 12px;
  color: #fff !important;
  background: transparent;
  font-size: 1rem;

  // the lit-window marker: a short orange bar that lights beside the active row
  &::before {
    content: '';
    position: absolute;
    left: 8px;
    top: 50%;
    width: 3px;
    height: 0;
    border-radius: 2px;
    background: $orange2;
    transform: translateY(-50%);
    transition: height 0.32s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &.is-active,
  &:hover {
    background: rgba(255, 255, 255, 0.06);
    color: #fff !important;

    &::before {
      height: 26px;
    }
  }

  &.router-link-active .np-title {
    color: $orange2;
  }
}

.np-title {
  font-weight: 600;
  font-size: 1rem;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.np-lead {
  max-width: 34ch;
  font-size: 0.8125rem;
  line-height: 1.45;
  letter-spacing: 0;
  color: $on-dark-muted;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.np-preview {
  position: relative;
  aspect-ratio: 4 / 5;
  border-radius: 14px;
  overflow: hidden;
  background: #111a26;
}

.np-plate {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.45s ease;

  > img,
  .np-portraits img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transform: scale(1.07);
    filter: brightness(0.7);
    transition: transform 1.4s cubic-bezier(0.22, 1, 0.36, 1), filter 0.9s ease;
  }

  &.is-active {
    opacity: 1;

    > img,
    .np-portraits img {
      transform: scale(1);
      filter: brightness(1);
    }
  }
}

.np-portraits {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
  gap: 2px;

  img {
    object-position: 50% 20%;
  }
}

.np-sample {
  position: absolute;
  left: 10px;
  bottom: 10px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  font-size: 0.75rem;
  color: #fff;
}

@keyframes np-open {
  from {
    opacity: 0;
    clip-path: inset(0 0 92% 0 round 20px);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 20px);
  }
}

@keyframes np-item {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dropdown-content.np,
  .np-list li {
    animation: none;
  }

  .np-plate,
  .np-plate > img,
  .np-plate .np-portraits img,
  .np-link::before {
    transition: none;
  }
}

// Short desktop windows: the picture shrinks before the list does.
@media (max-width: 1180px) {
  .dropdown-content.np {
    grid-template-columns: minmax(0, 1fr) 240px;
  }
}
</style>
