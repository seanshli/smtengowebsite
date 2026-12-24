<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import Header from '@/layout/header.vue'
import Footer from '@/layout/footer.vue'
import Cookie from '@/components/cookie.vue'
// The chat button is not needed for the first view: load its code (matcher, data) once the page is idle.
const Chatbot = defineAsyncComponent(() => import('@/components/Chatbot.vue'))
const chatReady = ref(false)
import { useRouter } from 'vue-router'
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue'
import { installSiteTracking, noteScrollProgress } from '@/utils/siteTracking'

const router = useRouter()
const scrollProgress = ref(0)

const isShowHeaderFooter = computed(() => {
  const path = window.location.pathname
  return path !== '/display' && !path.startsWith('/admin')
})

// ── Scroll progress bar + header shrink ──
function onScroll() {
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  scrollProgress.value = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0
  noteScrollProgress(docHeight > 0 ? scrollTop / docHeight : 1)

  const header = document.querySelector('.header') as HTMLElement
  if (header) {
    header.classList.toggle('scrolled', scrollTop > 50)
  }
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  installSiteTracking(router)
  const idle = (cb: () => void) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 2000))
  if (document.readyState === 'complete') idle(() => { chatReady.value = true })
  else window.addEventListener('load', () => idle(() => { chatReady.value = true }), { once: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <!-- Scroll progress bar -->
  <div
    class="scroll-progress"
    :style="{ width: scrollProgress + '%' }"
  ></div>

  <Header v-if="isShowHeaderFooter"></Header>
  <Cookie v-if="isShowHeaderFooter"></Cookie>
  <RouterView />
  <Chatbot v-if="isShowHeaderFooter && chatReady"></Chatbot>
  <Footer v-if="isShowHeaderFooter"></Footer>
</template>
