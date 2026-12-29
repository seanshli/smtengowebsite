<template>
  <main class="hm" ref="motionRoot">
    <!-- ─── HERO: the building you already live in (facelift 2026-11-24, Sean approved the
         realistic comp). One ordinary Taiwanese mixed-use building at dusk; each lit window
         opens a solution, the front desk by the lobby door starts the conversation. -->
    <BuildingHero id="home" />
    <SolutionRooms />

    <!-- ─── THREE INTERFACES, ONE ACCOUNT (parchment tile; copy mirrors /product §2.3) -->
    <section id="interfaces" class="hm-tile hm-tile-parchment">
      <div class="hm-wrap">
        <header class="hm-head hm-head-split" data-reveal>
          <h2 class="hm-h2">{{ T.ifTitle }}</h2>
          <p class="hm-lead">{{ T.ifSub }}</p>
        </header>
        <div class="hm-if-grid" data-reveal-group>
          <div class="hm-if-item hm-if-tablet">
            <div class="hm-plate"><picture class="pic-block"><source type="image/webp" srcset="/images/screens/01-home-tablet-1000.webp 1000w, /images/screens/01-home-tablet.webp 2000w" sizes="(max-width: 760px) 92vw, 640px" /><img src="/images/screens/01-home-tablet.png" :alt="T.altTablet" width="2000" height="1200" loading="lazy" /></picture></div>
            <p class="hm-cap"><strong>{{ T.ifTablet }}</strong>{{ T.ifTabletCap }}</p>
          </div>
          <!-- One phone column for both stores (review 2026-11-05): the Android column was
               an empty box holding a badge, and there is no Android screenshot to put in it. -->
          <div class="hm-if-item hm-if-phone">
            <div class="hm-iphone"><picture class="pic-block"><source type="image/webp" srcset="/images/screens/12-home-iphone-400.webp 400w, /images/screens/12-home-iphone.webp 800w" sizes="(max-width: 760px) 70vw, 360px" /><img src="/images/screens/12-home-iphone.png" :alt="T.altPhone" width="800" height="1731" loading="lazy" /></picture></div>
            <p class="hm-cap"><strong>iPhone / iPad</strong>{{ T.ifIosCap }}</p>
            <p class="hm-cap"><strong>{{ T.ifAndroid }}</strong>{{ T.ifAndroidCap }}</p>
            <div class="hm-if-stores">
              <a class="hm-store" href="https://apps.apple.com/tw/app/id6680188565" target="_blank" rel="noopener" data-track="home:app-store">
                <img :src="locale.startsWith('zh') ? '/images/badges/app-store-zh-tw.svg' : '/images/badges/app-store-en.svg'" :alt="T.altAppStore" width="120" height="40" loading="lazy" />
              </a>
              <a class="hm-store hm-store-google" href="https://play.google.com/store/apps/details?id=tw.smtengo.engohome.android" target="_blank" rel="noopener" data-track="home:google-play">
                <img src="/images/badges/google-play-en.png" :alt="T.altGooglePlay" height="40" loading="lazy" />
              </a>
            </div>
          </div>
        </div>
        <p class="hm-fine" data-reveal>{{ T.ifNote }}</p>
      </div>
    </section>

    <!-- ─── A DAY WITH ENGO (dark tile): the one live thing. Four scenes from the
         模型屋 demo home step through the day; the orange outline sits on the matching
         card of the real 場景 screen (10-scenes-tablet.png, crop only). It is an
         annotation, not UI. Pauses on hover/focus; with reduced motion it does not
         advance. All four texts stay in the DOM (no hidden content). -->
    <section id="day" ref="dayRoot" class="hm-tile hm-tile-dark hm-day" :data-day="day"
             @mouseenter="dayHover = true" @mouseleave="dayHover = false"
             @focusin="dayHover = true" @focusout="dayHover = false">
      <div class="hm-wrap hm-day-layout">
        <div class="hm-day-copy">
          <header class="hm-head" data-reveal>
            <h2 class="hm-h2">{{ T.dayTitle }}</h2>
            <p class="hm-lead">{{ T.daySub }}</p>
          </header>
          <div class="hm-day-list" role="tablist" :aria-label="T.dayTitle">
            <button v-for="(m, i) in T.dayMoments" :key="m.time" type="button" role="tab"
                    class="hm-moment" :class="{ 'is-on': i === day }" :aria-selected="i === day"
                    @click="pickDay(i)">
              <span class="hm-moment-time">{{ m.time }}</span>
              <span class="hm-moment-name">{{ m.name }}</span>
              <span class="hm-moment-body">{{ m.body }}</span>
              <span v-if="i === day && dayAuto" :key="'bar' + dayTick" class="hm-moment-bar" :class="{ 'is-paused': dayHover }" aria-hidden="true"></span>
            </button>
          </div>
          <p data-reveal>
            <router-link to="/tutorial#howto-scene" class="hm-link hm-link-on-dark">{{ T.dayLink }}<span class="hm-chev" aria-hidden="true">›</span></router-link>
          </p>
        </div>
        <figure class="hm-day-screen" data-reveal>
          <!-- The room light behind the tablet follows the scene: morning wash, out when
               you leave, warm when you are home, a low amber at night. Decoration only. -->
          <span class="hm-day-glow" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
          <div class="hm-plate hm-day-plate">
            <span class="hm-day-shot">
              <img src="/images/screens/10-scenes-tablet.png" :alt="T.capScenes" width="2000" height="1200" loading="lazy" />
              <span class="hm-day-ring" :style="{ left: DAY_RING[day] + '%' }" aria-hidden="true"><span :key="'tap' + dayTick" class="hm-day-tap"></span></span>
            </span>
          </div>
          <figcaption class="hm-cap hm-cap-on-dark">{{ T.dayScreenCap }}</figcaption>
        </figure>
      </div>
    </section>

    <!-- ─── SIGNATURE SCENE: the home wires itself to the hub (kept) ── -->
    <HomeLivingLines />

    <!-- ─── FOUR CAPABILITIES (white tile): 2×2 utility cards, hairline, no shadow ── -->
    <section id="capabilities" class="hm-tile hm-tile-white">
      <div class="hm-wrap">
        <header class="hm-head hm-head-split" data-reveal>
          <h2 class="hm-h2">{{ T.capTitle }}</h2>
          <p class="hm-lead">{{ T.capSub }}</p>
        </header>
        <div class="hm-cap-grid" data-reveal-group>
          <router-link to="/tutorial#howto-devicedata" class="hm-card">
            <div class="hm-card-media hm-card-media-phone"><div class="hm-iphone hm-iphone-sm"><img src="/images/howto/devicedata/01-power.png" :alt="T.capData" width="800" height="1731" loading="lazy" /></div></div>
            <div class="hm-card-text"><strong>{{ T.capData }}</strong><span>{{ T.capDataSub }}</span></div>
          </router-link>
          <router-link to="/tutorial#howto-scene" class="hm-card">
            <div class="hm-card-media"><div class="hm-plate hm-plate-sm"><img src="/images/screens/10-scenes-tablet.png" :alt="T.capScenes" width="2000" height="1200" loading="lazy" /></div></div>
            <div class="hm-card-text"><strong>{{ T.capScenes }}</strong><span>{{ T.capScenesSub }}</span></div>
          </router-link>
          <div class="hm-card">
            <div class="hm-card-media hm-card-media-quote"><span class="hm-voice-quote">{{ T.capVoiceQuote }}</span></div>
            <div class="hm-card-text"><strong>{{ T.capVoice }}</strong><span>{{ T.capVoiceSub }}</span></div>
          </div>
          <router-link to="/tutorial#howto-warehouse" class="hm-card">
            <div class="hm-card-media hm-card-media-list">
              <ul class="hm-card-list"><li v-for="c in T.capWarehouseChips" :key="c">{{ c }}</li></ul>
            </div>
            <div class="hm-card-text"><strong>{{ T.capWarehouse }}</strong><span>{{ T.capWarehouseSub }}</span></div>
          </router-link>
        </div>
      </div>
    </section>

    <!-- ─── HMS × BMS (parchment tile) ───────────────────────────────── -->
    <section id="community" class="hm-tile hm-tile-parchment">
      <div class="hm-wrap hm-bms-grid">
        <div class="hm-bms-copy" data-reveal>
          <h2 class="hm-h2">{{ T.bmsTitle }}</h2>
          <p class="hm-lead">{{ T.bmsSub }}</p>
          <ul class="hm-bms-list">
            <li v-for="item in T.bmsItems" :key="item">{{ item }}</li>
          </ul>
          <!-- Builder developments are named here for brand recognition (Sean 2026-12-25). -->
          <p v-if="bmsCases.length" class="hm-builders">
            <strong>{{ T.bmsBuilders }}</strong>
            <router-link v-for="c in bmsCases" :key="c.id" :to="'/cases/' + c.id" class="hm-link" @click="trackEvent('case_click', { case_id: c.id, title: c.title.en })">{{ pick(c.title) }}<span class="hm-chev" aria-hidden="true">›</span></router-link>
          </p>
        </div>
        <div class="hm-bms-media" data-reveal-group>
          <div class="hm-plate hm-plate-land"><img src="/images/screens/09-notification-tablet.png" :alt="T.altAnnounce" width="1400" height="840" loading="lazy" /></div>
          <router-link :to="'/cases/' + bmsCase.id" class="hm-photo" v-if="bmsCase">
            <img :src="bmsCase.image" :alt="pick(bmsCase.title)" loading="lazy" />
            <p class="hm-cap"><strong>{{ pick(bmsCase.title) }}</strong>{{ T.bmsPhotoSub }}</p>
          </router-link>
        </div>
      </div>
    </section>

    <!-- ─── PROOF (white tile): real photographs only ─────────────────── -->
    <section id="proof" class="hm-tile hm-tile-white">
      <div class="hm-wrap">
        <header class="hm-head hm-head-row" data-reveal>
          <h2 class="hm-h2">{{ T.proofTitle }}</h2>
          <router-link to="/cases" class="hm-link">{{ T.proofAll }}<span class="hm-chev" aria-hidden="true">›</span></router-link>
        </header>
        <div class="hm-proof-grid" data-reveal-group>
          <!-- Private homes: captions carry location + room layout only, never the building's name. -->
          <router-link v-for="c in proofCases" :key="c.id" :to="'/cases/' + c.id" class="hm-photo" @click="trackEvent('case_click', { case_id: c.id, title: c.title.en })">
            <img :src="c.image" :alt="caseLabel(c)" loading="lazy" />
            <p class="hm-cap"><strong>{{ caseLabel(c) }}</strong>{{ pick(c.category) }}</p>
          </router-link>
          <div class="hm-showroom">
            <p class="hm-showroom-title">{{ T.showroomTitle }}</p>
            <ul>
              <li v-for="s in showrooms" :key="s.id"><router-link :to="'/cases/' + s.id">{{ pick(s.title) }}</router-link><span>{{ pick(s.location) }}</span></li>
            </ul>
            <router-link to="/contact" class="hm-link" @click="trackCta('showroom')">{{ T.cta }}<span class="hm-chev" aria-hidden="true">›</span></router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── NEWS: the lobby notice board (building world) ─────────────── -->
    <NewsBoard />

    <!-- ─── Questions asked at the desk before starting ─────────────────── -->
    <DeskQa />

    <!-- ─── CTA (dark tile) ──────────────────────────────────────────── -->
    <section id="cta" class="hm-tile hm-tile-dark hm-cta">
      <div class="hm-wrap hm-center" data-reveal>
        <h2 class="hm-h2">{{ T.ctaTitle }}</h2>
        <p class="hm-lead">{{ T.ctaSub }}</p>
        <div class="hm-cta-row">
          <router-link to="/contact" class="hm-pill hm-pill-primary" @click="trackCta('band')">{{ T.cta }}</router-link>
          <a href="https://lin.ee/THIUSjW" class="hm-pill hm-pill-ghost hm-pill-ghost-dark" target="_blank" rel="noopener" data-track="home:line-band" @click="trackCta('line-band')">{{ T.lineCta }}</a>
        </div>
        <p class="hm-fine hm-fine-on-dark">02-27510218&#x3000;{{ T.hours }}</p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
// Below the fold and heavy (GSAP + plugins, the full case list): load after first paint, not before it.
// Both used to sit on the hero's critical path on phones (mobile trace, 2026-12-23).
const HomeLivingLines = defineAsyncComponent(() => import('@/components/HomeLivingLines.vue'))
import BuildingHero from '@/components/BuildingHero.vue'
import SolutionRooms from '@/components/SolutionRooms.vue'
import NewsBoard from '@/components/NewsBoard.vue'
import DeskQa from '@/components/DeskQa.vue'
import { useEditorialMotion } from '@/composables/useEditorialMotion'
import { useAnalytics } from '@/utils/analytics'

const { locale } = useI18n()
const { trackEvent } = useAnalytics()
const motionRoot = ref<HTMLElement | null>(null)
useEditorialMotion(motionRoot)

// Locales without their own copy (fr/ja/es) fall back to English, like COPY below; zh variants fall back to zh.
const isZh = () => locale.value.startsWith('zh')
const pick = (o: any) => (o ? (o[locale.value] ?? (isZh() ? o.zh : o.en) ?? o.zh ?? o.en ?? '') : '')

// Proof uses only cases that carry a real photograph (the shared illustration
// is `case-home.jpg`); the two showrooms are linked by name, not shown as photos.
const cases = shallowRef<any[]>([])
onMounted(() => { import('@/data/cases.json').then((m) => { cases.value = m.default as any[] }) })
const hasPhoto = (c: any) => typeof c.image === 'string' && !c.image.endsWith('case-home.jpg')
const proofCases = computed(() => cases.value.filter((c) => hasPhoto(c) && c.category?.en !== 'Property Development').slice(0, 2))
const bmsCases = computed(() => cases.value.filter((c) => c.category?.en === 'Property Development'))
const bmsCase = computed(() => bmsCases.value.find(hasPhoto) ?? null)
const showrooms = computed(() => cases.value.filter((c) => c.category?.en === 'Showroom'))

const trackCta = (location: string) => trackEvent('cta_click', { location, page: 'home' })

// ── hero loop: never animate for visitors who asked for reduced motion ───────────
const heroVideo = ref<HTMLVideoElement | null>(null)
const resumeHero = () => {
  const v = heroVideo.value
  if (v && v.paused && !document.hidden && !reducedMotion()) v.play?.()?.catch?.(() => {})
}
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// ── day player ─────────────────────────────────────────────────────────────
// Left edge (%) of each scene card on 10-scenes-tablet.png (2000×1200): 回家 228px,
// 離家 649px, 早安 1069px, 晚安 1490px. Moments run 早安 → 離家 → 回家 → 晚安.
const DAY_RING = [53.45, 32.45, 11.4, 74.5]
const DAY_MS = 5200
const day = ref(0)
const dayTick = ref(0)          // restarts the progress bar animation
const dayHover = ref(false)
const dayInView = ref(false)
const dayAuto = ref(false)      // false under reduced motion: no advance, no bar
const dayRoot = ref<HTMLElement | null>(null)
let dayTimer: ReturnType<typeof setInterval> | null = null
let dayObserver: IntersectionObserver | null = null
const stopDay = () => { if (dayTimer) { clearInterval(dayTimer); dayTimer = null } }
const startDay = () => {
  stopDay()
  if (!dayAuto.value || !dayInView.value || dayHover.value) return
  dayTimer = setInterval(() => { day.value = (day.value + 1) % 4; dayTick.value++ }, DAY_MS)
}
const pickDay = (i: number) => { day.value = i; dayTick.value++; trackEvent('ui_click', { section: 'day', label: String(i) }) }
watch([dayHover, dayInView], startDay)

onMounted(() => {
  // Vue does not reliably reflect `muted` as a property, and browsers only autoplay
  // muted video, so set it and start playback here (never under reduced motion).
  const v = heroVideo.value
  if (v) {
    v.muted = true
    if (reducedMotion()) v.pause()
    else v.play?.()?.catch?.(() => { /* autoplay refused: the poster stays */ })
  }
  document.addEventListener('visibilitychange', resumeHero)
  dayAuto.value = !reducedMotion()
  if (dayRoot.value && 'IntersectionObserver' in window) {
    dayObserver = new IntersectionObserver(([e]) => { dayInView.value = e.isIntersecting }, { threshold: 0.35 })
    dayObserver.observe(dayRoot.value)
  }
})
onUnmounted(() => { stopDay(); dayObserver?.disconnect(); document.removeEventListener('visibilitychange', resumeHero) })
// "新北，兩房兩廳一衛": the room layout is lifted out of the title so the caption never
// carries a development name.
const caseLabel = (c: any) => {
  const layout = (String(pick(c.title)).match(/[一二三四五六兩\d]+房\S*|\d+\s?BR\S*/i) || [''])[0]
  return [pick(c.location), layout].filter(Boolean).join(isZh() ? '，' : ', ')
}

// Copy: short, concrete, benefit-first. Every claim below is lifted from KB-001 A.17 /
// the existing site; scene names are the ones on the real 場景 screen.
// zh, zhCN and en are written out; the other locales fall back to en.
const COPY: Record<string, Record<string, any>> = {
  zh: {
    houseCap: '回家，燈先亮；離家，一鍵全關。',
    houseAlt: '插畫：兩層樓住家的剖面。enGo 中樞連到各房間的燈光、空調與廚房，有人在的房間亮起。',
    dayScreenCap: '示範住家平板上的「場景」頁。橘框標出這個時段執行的情境。',
    cta: '預約體驗', seeProduct: '看產品介紹', lineCta: '用 LINE 問我們',
    figureLabel: 'enGo 牆掛平板與手機 App', altAppStore: '在 App Store 下載', altGooglePlay: '在 Google Play 取得',
    altTablet: 'enGo 牆掛平板首頁，依房間分組的裝置卡片', altPhone: 'iPhone 上的 enGo智慧管家首頁，模型屋示範住家', altAnnounce: '平板上的通知頁：電鈴設定、信箱、包裹',
    ifTitle: '三種介面，一組帳號。',
    ifSub: '牆掛平板在家裡當主控台，手機在外面接手。',
    ifTablet: 'enGo 牆掛平板', ifTabletCap: '家電、情境、設備數據、社區服務，加上平板專屬的語音。',
    ifIosCap: '在外遠端掌握，同一組帳號。', ifAndroid: 'Android 手機', ifAndroidCap: '公告、報修、預約，隨時看。',
    ifNote: '手機 App「enGo智慧管家」於 App Store 與 Google Play 免費下載。語音操作為牆掛平板專屬。',
    dayTitle: '一天，就這樣過。',
    daySub: '一鍵執行，或依時間與感測器自動觸發。示範住家的四個情境，名稱由您決定。',
    dayLink: '看情境怎麼設定',
    dayMoments: [
      { time: '07:00', name: '早安模式', body: '窗簾與燈光跟著你起床。用電趨勢，平板和手機都看得到。' },
      { time: '08:10', name: '離家模式', body: '關全部燈、關空調。不用回頭檢查。' },
      { time: '18:40', name: '回家模式', body: '包裹到了、公告更新了，都在同一支 App。進門一鍵，燈先亮。' },
      { time: '23:00', name: '晚安模式', body: '一鍵關掉全家的燈。' },
    ],
    capTitle: '每天都會用到的四件事。', capSub: '照明、插座、窗簾、空調、感測器、攝影機。一台平板，看見、控制、自動化。',
    capData: '設備數據', capDataSub: '用電趨勢、用電分布、用水量、空氣品質。平板與手機都有。',
    capVoice: '語音操作', capVoiceSub: '牆掛平板專屬。涉及安全的裝置會先向您確認。', capVoiceQuote: '「開客廳燈」',
    capWarehouse: '庫存管理', capWarehouseSub: '濾芯、電池、備品放哪裡、剩多少。', capWarehouseChips: ['物品', '櫃位', '低庫存提醒'],
    capScenes: '情境', capScenesSub: '「離家」等於關全部燈加關空調。一鍵執行，或依時間、感測器自動觸發。',
    bmsTitle: '一棟大樓，一個大腦。', bmsSub: '社區服務與家裡的裝置，同一個 App、同一台平板。',
    bmsItems: ['社區公告與通知', '報修與工單追蹤', '公設預約', '包裹通知與取件'],
    bmsBuilders: '合作建案', bmsPhotoSub: '住家端的智慧整合（示意圖）',
    proofTitle: '真實住家。', proofAll: '看全部案例', showroomTitle: '兩個展示間，親自走一趟。',
    ctaTitle: '想看看您家會變成什麼樣子？', ctaSub: '留下聯繫方式，我們安排展示間體驗與規劃建議。', hours: '週一至週五 09:00-18:00',
  },
  zhCN: {
    houseCap: '回家，灯先亮；离家，一键全关。',
    houseAlt: '插画：两层楼住家的剖面。enGo 中枢连到各房间的灯光、空调与厨房，有人在的房间亮起。',
    dayScreenCap: '示范住家平板上的「场景」页。橙框标出这个时段执行的情境。',
    cta: '预约体验', seeProduct: '看产品介绍', lineCta: '用 LINE 问我们',
    figureLabel: 'enGo 壁挂平板与手机 App', altAppStore: '在 App Store 下载', altGooglePlay: '在 Google Play 获取',
    altTablet: 'enGo 壁挂平板首页，依房间分组的设备卡片', altPhone: 'iPhone 上的 enGo智慧管家首页，模型屋示范住家', altAnnounce: '平板上的通知页：电铃设置、信箱、包裹',
    ifTitle: '三种界面，一组账号。',
    ifSub: '壁挂平板在家里当主控台，手机在外面接手。',
    ifTablet: 'enGo 壁挂平板', ifTabletCap: '家电、情境、设备数据、社区服务，加上平板专属的语音。',
    ifIosCap: '在外远程掌握，同一组账号。', ifAndroid: 'Android 手机', ifAndroidCap: '公告、报修、预约，随时看。',
    ifNote: '手机 App「enGo智慧管家」于 App Store 与 Google Play 免费下载。语音操作为壁挂平板专属。',
    dayTitle: '一天，就这样过。',
    daySub: '一键执行，或依时间与传感器自动触发。示范住家的四个情境，名称由您决定。',
    dayLink: '看情境怎么设定',
    dayMoments: [
      { time: '07:00', name: '早安模式', body: '窗帘与灯光跟着你起床。用电趋势，平板和手机都看得到。' },
      { time: '08:10', name: '离家模式', body: '关全部灯、关空调。不用回头检查。' },
      { time: '18:40', name: '回家模式', body: '包裹到了、公告更新了，都在同一个 App。进门一键，灯先亮。' },
      { time: '23:00', name: '晚安模式', body: '一键关掉全家的灯。' },
    ],
    capTitle: '每天都会用到的四件事。', capSub: '照明、插座、窗帘、空调、传感器、摄像头。一台平板，看见、控制、自动化。',
    capData: '设备数据', capDataSub: '用电趋势、用电分布、用水量、空气质量。平板与手机都有。',
    capVoice: '语音操作', capVoiceSub: '壁挂平板专属。涉及安全的设备会先向您确认。', capVoiceQuote: '「开客厅灯」',
    capWarehouse: '库存管理', capWarehouseSub: '滤芯、电池、备品放哪里、剩多少。', capWarehouseChips: ['物品', '柜位', '低库存提醒'],
    capScenes: '情境', capScenesSub: '「离家」等于关全部灯加关空调。一键执行，或依时间、传感器自动触发。',
    bmsTitle: '一栋大楼，一个大脑。', bmsSub: '社区服务与家里的设备，同一个 App、同一台平板。',
    bmsItems: ['社区公告与通知', '报修与工单追踪', '公设预约', '包裹通知与取件'],
    bmsBuilders: '合作建案', bmsPhotoSub: '住家端的智能整合（示意图）',
    proofTitle: '真实住家。', proofAll: '看全部案例', showroomTitle: '两个展示间，亲自走一趟。',
    ctaTitle: '想看看您家会变成什么样子？', ctaSub: '留下联系方式，我们安排展示间体验与规划建议。', hours: '周一至周五 09:00-18:00',
  },
  en: {
    houseCap: 'Home: the lights come on first. Away: one tap turns everything off.',
    houseAlt: 'Illustration: a cutaway of a two-storey home. The enGo hub links the lights, air conditioning and kitchen in each room; occupied rooms light up.',
    dayScreenCap: 'The Scenes screen on the demo home\'s tablet. The orange outline marks the scene that runs at this time.',
    cta: 'Book a visit', seeProduct: 'See the product', lineCta: 'Ask us on LINE',
    figureLabel: 'enGo wall tablet and phone app', altAppStore: 'Download on the App Store', altGooglePlay: 'Get it on Google Play',
    altTablet: 'enGo wall tablet home screen with device cards grouped by room', altPhone: 'enGo智慧管家 home screen on iPhone, Model Home demo household', altAnnounce: 'Notifications page on the tablet: doorbell settings, mailbox and parcel',
    ifTitle: 'Three interfaces. One account.',
    ifSub: 'The wall tablet runs the home. Your phone takes over when you are out.',
    ifTablet: 'enGo wall tablet', ifTabletCap: 'Devices, scenes, device data and community services, plus tablet-only voice.',
    ifIosCap: 'Remote control on the go, same account.', ifAndroid: 'Android phone', ifAndroidCap: 'Announcements, repairs and bookings, anytime.',
    ifNote: 'The app is free on the App Store and Google Play, listed as enGo智慧管家. Voice control is wall-tablet only.',
    dayTitle: 'A day, the easy way.',
    daySub: 'One tap, or triggered by time and sensors. Four scenes from the demo home; the names are yours.',
    dayLink: 'How scenes are set up',
    dayMoments: [
      { time: '07:00', name: 'Good morning', body: 'Curtains and lights wake up with you. Energy trend on the tablet and the phone.' },
      { time: '08:10', name: 'Away', body: 'All lights off, AC off. No walking back to check.' },
      { time: '18:40', name: 'Home', body: 'A parcel and a notice, in the same app. One tap at the door, lights first.' },
      { time: '23:00', name: 'Good night', body: 'One tap, and every light in the house is off.' },
    ],
    capTitle: 'Four things you will use every day.', capSub: 'Lighting, outlets, curtains, air conditioning, sensors, cameras. One tablet to see, control and automate.',
    capData: 'Device data', capDataSub: 'Energy trend and share, water use, air quality. On the tablet and in the app.',
    capVoice: 'Voice control', capVoiceSub: 'Wall tablet only. Safety-related devices ask for confirmation first.', capVoiceQuote: '"Living room lights on"',
    capWarehouse: 'Inventory', capWarehouseSub: 'Where the filters, batteries and spares are, and how many are left.', capWarehouseChips: ['Items', 'Cabinets', 'Low-stock alerts'],
    capScenes: 'Scenes', capScenesSub: '"Away" means all lights off and AC off. One tap, or by time and sensor.',
    bmsTitle: 'One brain. Every building.', bmsSub: 'Community services and the home, in the same app and the same tablet.',
    bmsItems: ['Announcements and notices', 'Repair requests and tracking', 'Facility booking', 'Parcel notice and pickup'],
    bmsBuilders: 'Developments with enGo', bmsPhotoSub: 'Smart systems inside the homes (illustrative image)',
    proofTitle: 'Real homes.', proofAll: 'All cases', showroomTitle: 'Two showrooms. Come and see.',
    ctaTitle: 'Curious what your home would look like?', ctaSub: 'Leave your details and we will arrange a showroom visit and planning advice.', hours: 'Mon to Fri 09:00-18:00',
  },
}
const T = computed(() => COPY[locale.value] ?? COPY.en)
</script>

<style scoped lang="scss">
@import '../css/utils/variables';

// ─── Building-world tokens (DESIGN.md; critique F2/F8, 2026-12-20) ─────────
// The home middle used the old Apple profile (white / #f5f5f7 / #272729). It now takes the
// same palette as the hero and the solution rooms: terrazzo paper and band, world ink,
// one dusk-ink band, window-glow on green, action for fills and links.
$ink: #1c2430;
$ink-48: #4a525c;
$ink-80: #4a525c;
$paper: #fbf8f2;
$parchment: #e6e0d5;
$tile-dark: #0b121c;
$tile-dark-2: #18222e;
$hairline: rgba(28, 36, 48, .14);
$on-dark-muted: rgba(251, 248, 242, .86);
$orange2: #ffd2a6;
$brand-orange-text: #b3460f;
$brand-orange: #c94f12;
$product-shadow: rgba(0, 0, 0, .22) 3px 5px 30px 0;
$display: 'Noto Sans TC', system-ui, -apple-system, sans-serif;

.hm { background: $paper; color: $ink; font-family: $display; }
.hm a:focus-visible { outline: 2px solid $brand-orange-text; outline-offset: 3px; }
.hm-tile-dark a:focus-visible { outline-color: $orange2; }
.hm-wrap { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding-inline: var(--w-gutter); }
.hm-center { text-align: center; }

// Tiles: edge to edge, 0 gap, the colour change is the divider.
.hm-tile { padding: clamp(48px, 9vw, 112px) 0; }
.hm-tile-white { background: $paper; color: $ink; }
.hm-tile-parchment { background: $parchment; color: $ink; }
.hm-tile-dark { background: $tile-dark; color: $paper; .hm-h2 { color: #fff; } .hm-lead, .hm-moment-body { color: $on-dark-muted; } }

// ─── type ladder: 600 / 400 / 300, negative tracking at display sizes ─────
.hm-h2 {
  font-family: $display; font-weight: 600; letter-spacing: -.02em; line-height: 1.2; margin: 0; color: inherit;
  font-size: var(--fs-h2);
}
.hm-lead { font-size: clamp(1.15rem, 1.7vw, 1.5rem); font-weight: 400; line-height: 1.4; letter-spacing: -.005em; color: $ink; margin: 14px auto 0; max-width: 34em; }
.hm-head { margin-bottom: clamp(28px, 5vw, 64px); }
.hm-head-split {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px clamp(32px, 5vw, 80px); align-items: end;
  .hm-h2, .hm-lead { margin: 0; }
  @media (max-width: 834px) { grid-template-columns: 1fr; }
}
.hm-head-row { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; flex-wrap: wrap; }
.hm-cap { margin: 14px 0 0; font-size: 1.0625rem; line-height: 1.47; letter-spacing: -.022em; color: $ink-80; strong { display: block; color: $ink; font-weight: 600; } }
.hm-fine { margin: 40px 0 0; font-size: .875rem; line-height: 1.43; color: $ink-80; }
.hm-fine-on-dark { color: $on-dark-muted; margin-top: 22px; }

// ─── the one accent: pills and links ──────────────────────────────────────
.hm-pill {
  display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; text-decoration: none;
  font-size: 1.0625rem; font-weight: 400; letter-spacing: -.022em; padding: 11px 22px; min-height: 44px; border-radius: 9999px;
  transition: transform .15s ease, background .2s ease; &:active { transform: scale(.95); }
}
// $brand-orange-text as the fill: white label reaches 5.27:1 (AA); $brand-orange itself is only 3.7:1.
.hm-pill-primary { background: $brand-orange; color: #fff; &:hover { background: $brand-orange-text; } }
.hm-pill-ghost { color: $brand-orange-text; border: 1px solid $brand-orange-text; &:hover { background: rgba($brand-orange, .06); } }
.hm-pill-ghost-dark { color: #fff; border-color: rgba(255, 255, 255, .55); &:hover { background: rgba(255, 255, 255, .08); } }
.hm-link { display: inline-flex; align-items: center; min-height: 44px; color: $brand-orange-text; text-decoration: none; font-size: 1.0625rem; letter-spacing: -.022em; &:hover { text-decoration: underline; } }
.hm-link-on-dark { color: $orange2; font-size: 1.1875rem; font-weight: 600; }
.hm-chev { margin-left: .25em; }
.hm-cta-row { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; margin-top: 28px; }
.hm-center .hm-cta-row + .hm-link { display: inline-flex; margin-top: 18px; }

// ─── device frames: brushed titanium body (Sean 2026-09-24) + the single product shadow
@mixin metal-frame($radius, $pad, $glass, $screen-radius) {
  position: relative; border-radius: $radius; padding: $pad;
  background:
    repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 1px, transparent 1px 3px),
    linear-gradient(135deg, #f4f6f8 0%, #c4cad2 16%, #e6e9ed 34%, #adb5bf 52%, #dde1e6 70%, #b6bdc6 86%, #eef1f4 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.95), inset 0 -1px 0 rgba(15,23,32,.28), $product-shadow;
  img { display: block; width: 100%; height: auto; border-radius: $screen-radius; box-shadow: 0 0 0 $glass #0c1219, 0 0 0 ($glass + 1px) rgba(255,255,255,.12); }
}
.hm-plate { @include metal-frame(26px, 16px, 7px, 12px); }
.hm-plate-sm { @include metal-frame(18px, 10px, 5px, 9px); }
.hm-plate-land img { aspect-ratio: 2000 / 1148; object-fit: cover; object-position: top; }
.hm-iphone { @include metal-frame(46px, 12px, 6px, 30px); img { aspect-ratio: 800 / 1731; } }
.hm-iphone-sm { @include metal-frame(34px, 9px, 5px, 22px); }
.hm-store { display: inline-flex; align-items: center; min-height: 44px; flex: none; line-height: 0; margin-top: 14px; img { height: 40px; width: auto; max-width: none; } }
.hm-store-google img { height: 58px; margin: -9px -12px; }

// ─── hero ─────────────────────────────────────────────────────────────────
.hm-hero { padding-top: clamp(84px, 9vw, 104px); padding-bottom: 0; overflow: hidden; }
.hm-kicker { font-size: 1.0625rem; font-weight: 600; letter-spacing: -.022em; color: $ink-80; margin: 12px 0 0; animation: hmRise .7s cubic-bezier(.22,1,.36,1) .05s both; }
.hm-title {
  font-family: $display; font-weight: 600; letter-spacing: -.03em; line-height: 1.05; color: $ink; margin: 0;
  font-size: clamp(2.6rem, 6.4vw, 5rem); animation: hmRise .8s cubic-bezier(.22,1,.36,1) .15s both;
}
.hm-lede { font-size: clamp(1.2rem, 1.9vw, 1.6rem); font-weight: 300; line-height: 1.4; color: $ink; max-width: 30em; margin: 18px auto 0; animation: hmRise .7s cubic-bezier(.22,1,.36,1) .3s both; }
.hm-hero .hm-cta-row, .hm-hero .hm-link { animation: hmRise .7s cubic-bezier(.22,1,.36,1) .45s both; }
// Copy left, the living house right. Left-aligned so the page stops reading as a
// centred template; the house is the only moving picture above the fold.
.hm-hero-grid {
  display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(32px, 5vw, 80px); align-items: center;
  padding-bottom: clamp(56px, 8vw, 96px);
  @media (max-width: 834px) { grid-template-columns: 1fr; }
}
.hm-hero-copy {
  .hm-lede { margin-left: 0; margin-right: 0; max-width: 24em; }
  .hm-kicker { margin-top: 18px; }
  .hm-cta-row { justify-content: flex-start; }
  .hm-link { display: inline-block; margin-top: 18px; }
}
.hm-hero-house {
  margin: 0; animation: hmRise 1s cubic-bezier(.22,1,.36,1) .35s both;
  // Poster colour of hero-home.jpg (#f8f0e3), so the crop edge disappears.
  .hm-house-video { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; object-position: 50% 58%; background: #f8f0e3; border-radius: 28px; }
}
.hm-house-cap { font-weight: 600; color: $ink; }

// ─── interfaces ───────────────────────────────────────────────────────────
.hm-if-grid {
  display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: end;
  @media (max-width: 834px) { grid-template-columns: 1fr; }
}
.hm-if-item { display: flex; flex-direction: column; .hm-iphone { width: 62%; margin: 0 auto; } }
.hm-if-phone { .hm-iphone { width: min(62%, 240px); } @media (max-width: 834px) { .hm-iphone { width: min(56%, 240px); } } }
.hm-if-stores { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; margin-top: 14px; .hm-store { margin-top: 0; } }

// ─── a day with enGo ──────────────────────────────────────────────────────
// Copy + scene list left, the real 場景 screen right. The list is the control.
.hm-day-layout {
  display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(32px, 5vw, 80px); align-items: center;
  @media (max-width: 960px) { grid-template-columns: 1fr; }
}
.hm-day-list { display: flex; flex-direction: column; margin-bottom: clamp(24px, 3vw, 36px); }
// clip (not hidden): keeps the glow inside the dark tile without making it a scroll
// container, so the tablet's view() timeline still follows the page.
.hm-day { overflow: clip; }
.hm-day-screen { margin: 0; position: relative; isolation: isolate; }
// Four light layers, one per scene; only the active one shows (opacity only, so it is cheap).
.hm-day-glow {
  position: absolute; inset: -34% -22%; z-index: -1; pointer-events: none;
  > span { position: absolute; inset: 0; opacity: 0; transition: opacity 1.2s cubic-bezier(.22,1,.36,1); }
  > span:nth-child(1) { background: radial-gradient(60% 56% at 24% 20%, rgba(255, 214, 160, .34), rgba(255, 214, 160, 0) 74%); }
  > span:nth-child(2) { background: radial-gradient(40% 36% at 50% 50%, rgba(255, 210, 166, .06), rgba(255, 210, 166, 0) 70%); }
  > span:nth-child(3) { background: radial-gradient(62% 60% at 56% 54%, rgba(242, 107, 33, .58), rgba(242, 107, 33, 0) 76%); }
  > span:nth-child(4) { background: radial-gradient(54% 40% at 50% 84%, rgba(242, 107, 33, .22), rgba(242, 107, 33, 0) 72%); }
}
.hm-day[data-day="0"] .hm-day-glow > span:nth-child(1),
.hm-day[data-day="1"] .hm-day-glow > span:nth-child(2),
.hm-day[data-day="2"] .hm-day-glow > span:nth-child(3),
.hm-day[data-day="3"] .hm-day-glow > span:nth-child(4) { opacity: 1; }
.hm-day-shot { position: relative; display: block; }
.hm-cap-on-dark { color: $on-dark-muted; }
// Annotation ring over the active scene card. Geometry measured on the 2000×1200 PNG.
.hm-day-ring {
  position: absolute; top: 40.7%; width: 19.8%; height: 18.9%;
  border: 3px solid $orange2; border-radius: 14px; box-shadow: 0 0 0 6px rgba(254, 139, 5, .22);
  transition: left .55s cubic-bezier(.22,1,.36,1); pointer-events: none;
}
.hm-moment {
  position: relative; display: grid; grid-template-columns: auto 1fr; column-gap: 18px; row-gap: 4px; align-items: baseline;
  width: 100%; padding: 16px 0 18px; text-align: left; font: inherit; color: inherit; background: none; border: 0;
  border-top: 1px solid rgba(255, 255, 255, .18); cursor: pointer; opacity: .7; transition: opacity .3s ease; // .7 keeps the dimmed body text at 5.3:1 on $tile-dark (.5 was 3.45:1, WCAG AA fail)
  &:hover, &.is-on { opacity: 1; }
  &:focus-visible { outline: 2px solid $orange2; outline-offset: 4px; opacity: 1; }
}
.hm-moment-time { grid-row: span 2; font-family: $display; font-weight: 600; font-size: clamp(1.6rem, 2.4vw, 2.1rem); line-height: 1; letter-spacing: -.03em; font-variant-numeric: tabular-nums; min-width: 4.2ch; }
.hm-moment-name { font-size: 1.1875rem; font-weight: 600; letter-spacing: -.01em; }
.hm-moment.is-on .hm-moment-time { color: $orange2; }
.hm-moment-body { margin: 0; font-size: 1rem; line-height: 1.47; letter-spacing: -.022em; }
.hm-moment-bar {
  position: absolute; left: 0; top: -1px; height: 2px; width: 100%; background: $orange2; transform-origin: left;
  animation: hmDayBar 5.2s linear both;
  &.is-paused { animation-play-state: paused; }
}

// ─── capabilities: utility cards, hairline, no shadow ─────────────────────
.hm-cap-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 20px;
  @media (max-width: 640px) { grid-template-columns: 1fr; }
}
.hm-card {
  display: flex; flex-direction: column; border: 1px solid $hairline; border-radius: 18px; background: $parchment; color: $ink; text-decoration: none; overflow: hidden;
  transition: transform .15s ease; &:active { transform: scale(.99); }
}
.hm-card-media { display: flex; align-items: center; justify-content: center; min-height: 300px; padding: 32px; }
.hm-card-media .hm-plate-sm { width: 92%; }
.hm-card-media-phone .hm-iphone-sm { width: 34%; max-width: 150px; }
.hm-card-media-quote { background: $tile-dark-2; }
.hm-voice-quote { font-family: $display; font-weight: 600; color: #fff; letter-spacing: -.02em; font-size: clamp(2rem, 3.4vw, 3rem); line-height: 1.1; }
.hm-card-list {
  list-style: none; margin: 0; padding: 0; width: 100%; max-width: 360px;
  li { padding: 16px 0; border-top: 1px solid $hairline; font-size: 1.3125rem; font-weight: 600; letter-spacing: -.01em; &:last-child { border-bottom: 1px solid $hairline; } }
}
.hm-card-text { padding: 0 32px 32px; display: flex; flex-direction: column; gap: 4px; strong { font-size: 1.3125rem; font-weight: 600; letter-spacing: -.01em; } span { font-size: 1.0625rem; line-height: 1.47; letter-spacing: -.022em; color: $ink-80; } }

// ─── HMS × BMS ────────────────────────────────────────────────────────────
.hm-bms-grid { display: grid; grid-template-columns: 6fr 6fr; gap: clamp(32px, 5vw, 72px); align-items: center; @media (max-width: 834px) { grid-template-columns: 1fr; } }
.hm-bms-copy .hm-lead { margin-left: 0; }
.hm-bms-list {
  list-style: none; padding: 0; margin: 28px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px;
  li { border-top: 1px solid $hairline; padding: 12px 0; font-size: 1.0625rem; letter-spacing: -.022em; }
}
.hm-builders {
  margin: 28px 0 0; display: grid; justify-items: start;
  strong { font-size: 1.0625rem; letter-spacing: -.022em; }
  .hm-link { text-align: left; }
}
.hm-bms-media { display: grid; gap: 24px; }
.hm-photo {
  display: block; text-decoration: none; color: $ink;
  img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; border-radius: 18px; }
}

// ─── proof ────────────────────────────────────────────────────────────────
.hm-proof-grid {
  display: grid; grid-template-columns: 3fr 2fr 2fr; gap: 24px; align-items: start;
  .hm-photo img { aspect-ratio: 4 / 3; }
  @media (max-width: 834px) { grid-template-columns: 1fr 1fr; .hm-photo:first-child { grid-column: 1 / -1; } }
  @media (max-width: 640px) { grid-template-columns: 1fr; }
}
.hm-showroom {
  border: 1px solid $hairline; border-radius: 18px; padding: 28px; display: flex; flex-direction: column; gap: 22px;
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; }
  li { display: flex; flex-direction: column; padding: 12px 0; border-top: 1px solid $hairline; a { display: inline-flex; align-items: center; align-self: flex-start; min-height: 44px; color: $ink; font-weight: 600; text-decoration: none; letter-spacing: -.01em; &:hover { color: $brand-orange-text; } } span { font-size: .875rem; color: $ink-80; } }
}
.hm-showroom-title { font-family: $display; font-weight: 600; font-size: 1.3125rem; letter-spacing: -.01em; line-height: 1.25; margin: 0; }

// ─── news + cta ───────────────────────────────────────────────────────────
.hm-cta .hm-lead { margin-bottom: 0; }

// ─── keyframes ────────────────────────────────────────────────────────────
// ─── day motion: the scene card is "pressed", the time ticks in, the tablet settles ─
@media (prefers-reduced-motion: no-preference) {
  .hm-day-tap {
    position: absolute; inset: -3px; border-radius: 14px; border: 2px solid $orange2;
    animation: hmTap .9s cubic-bezier(.16,1,.3,1) .35s both;
  }
  .hm-moment.is-on .hm-moment-time { animation: hmTick .5s cubic-bezier(.16,1,.3,1) both; }
  @supports (animation-timeline: view()) {
    .hm-day-plate {
      animation: hmSettle linear both; animation-timeline: view(); animation-range: entry 0% cover 38%;
    }
  }
}
@keyframes hmTap { from { opacity: .9; transform: scale(1); } to { opacity: 0; transform: scale(1.22); } }
@keyframes hmTick { from { opacity: .2; transform: translateY(.35em); } }
@keyframes hmSettle { from { transform: perspective(1400px) rotateX(12deg) translateY(36px) scale(.95); } }
@keyframes hmDayBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes hmRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .hm-kicker, .hm-title, .hm-lede, .hm-hero .hm-cta-row, .hm-hero .hm-link, .hm-hero-house { animation: none; }
  .hm-day-ring, .hm-moment, .hm-day-glow > span { transition: none; }
  .hm-pill, .hm-card { transition: none; }
}
</style>
