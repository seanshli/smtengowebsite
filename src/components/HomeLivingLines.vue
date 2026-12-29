<template>
  <section class="living-lines" ref="root" aria-label="enGo smart home ecosystem">
    <header class="ll-head">
      <h2 class="ll-title">{{ $t('whyEngoTagline1') }}</h2>
      <p class="ll-sub">{{ $t('whyEngoTagline2') }}</p>
    </header>

    <!-- The signature scene: device nodes connect themselves to the enGo hub
         as the visitor scrolls. Ink strokes for the devices, one orange for the
         hub and the travelling pulses (Apple contract). Pure viewBox
         SVG — no measurement, no resize handling needed. -->
    <svg
      class="ll-scene"
      viewBox="0 0 1000 660"
      fill="none"
      role="img"
      :aria-label="$t('whyEngoTagline2')"
    >
      <!-- connection paths, device -> hub -->
      <path
        v-for="(d, i) in devices"
        :key="'p' + i"
        ref="paths"
        class="ll-path"
        :d="d.path"
      />

      <!-- travelling pulse dots (hidden until lines are drawn) -->
      <circle
        v-for="(d, i) in devices"
        :key="'dot' + i"
        ref="dots"
        class="ll-dot"
        r="5"
      />

      <!-- device nodes -->
      <g
        v-for="(d, i) in devices"
        :key="'n' + i"
        ref="nodes"
        class="ll-node"
        :transform="`translate(${d.x}, ${d.y})`"
      >
        <!-- inner group exists so mobile CSS can scale the node around its
             own centre without clobbering the outer translate() -->
        <g class="ll-node-inner">
          <circle class="ll-node-ring" r="34" />
          <circle class="ll-node-core" r="27" />

          <!-- line glyph, drawn in ink -->
          <g class="ll-glyph">
            <path v-for="(seg, j) in d.icon" :key="j" :d="seg" />
          </g>

          <!-- label sits below the circle: gives the glyph the whole disc and
               stops 新風除濕機 being squeezed onto two 13px lines -->
          <text class="ll-node-label" y="54">{{ label(d) }}</text>
        </g>
      </g>

      <!-- hub -->
      <g class="ll-hub" transform="translate(500, 310)">
        <g class="ll-hub-inner">
          <circle class="ll-hub-halo" r="86" ref="halo" />
          <circle class="ll-hub-core" r="60" />
          <text class="ll-hub-label" y="7">enGo</text>
        </g>
      </g>
    </svg>
  </section>
</template>

<script lang="ts">
import { defineComponent, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

interface Device {
  x: number
  y: number
  path: string
  /** Line-glyph segments, drawn centred on the node origin at roughly 24x24. */
  icon: string[]
  zh: string
  zhCN: string
  en: string
  ja: string
  fr: string
  es: string
}

// Seven devices ringed around the hub at (500, 310). Curves bow outward so
// the drawn lines read as organic wiring, not spokes.
const DEVICES: Device[] = [
  {
    x: 150, y: 105, path: 'M 150 105 C 290 130, 360 220, 448 278',
    zh: '燈光', zhCN: '灯光', en: 'Lighting', ja: '照明', fr: 'Éclairage', es: 'Iluminación',
    icon: [
      'M 0 -11 A 7.5 7.5 0 0 1 4.2 2.2 L 4.2 5 L -4.2 5 L -4.2 2.2 A 7.5 7.5 0 0 1 0 -11 Z',
      'M -3.4 8.4 L 3.4 8.4'
    ]
  },
  {
    x: 500, y: 62, path: 'M 500 62 C 470 140, 520 190, 500 248',
    zh: '空調', zhCN: '空调', en: 'Climate', ja: '空調', fr: 'Climatisation', es: 'Clima',
    icon: [
      'M -10 -8 L 10 -8 L 10 0 L -10 0 Z',
      'M -5.5 4 Q -3 8 -0.5 4',
      'M 2 4 Q 4.5 8 7 4'
    ]
  },
  {
    x: 850, y: 105, path: 'M 850 105 C 710 130, 640 220, 552 278',
    zh: '窗簾', zhCN: '窗帘', en: 'Curtains', ja: 'カーテン', fr: 'Rideaux', es: 'Cortinas',
    icon: [
      'M -11 -9 L 11 -9',
      'M -7 -9 C -8.5 -2, -8.5 4, -9.5 9',
      'M 7 -9 C 8.5 -2, 8.5 4, 9.5 9',
      'M 0 -9 L 0 9'
    ]
  },
  {
    x: 88, y: 310, path: 'M 88 310 C 210 252, 330 368, 436 310',
    zh: '新風除濕機', zhCN: '新风除湿机', en: 'Fresh Air', ja: '新風除湿', fr: 'Air neuf', es: 'Aire fresco',
    icon: [
      'M -10 -5 L 1 -5 A 3.2 3.2 0 1 0 -2 -8.5',
      'M -10 1 L 4 1 A 3.2 3.2 0 1 1 1 4.5',
      'M -10 7 L 5 7'
    ]
  },
  {
    x: 150, y: 515, path: 'M 150 515 C 290 490, 360 400, 448 342',
    zh: '淨水', zhCN: '净水', en: 'Water', ja: '浄水', fr: 'Eau', es: 'Agua',
    icon: ['M 0 -10 C 5.5 -2.5, 8.5 1.5, 8.5 4 A 8.5 8.5 0 0 1 -8.5 4 C -8.5 1.5, -5.5 -2.5, 0 -10 Z']
  },
  {
    x: 500, y: 558, path: 'M 500 558 C 530 480, 480 430, 500 372',
    zh: '廚房', zhCN: '厨房', en: 'Kitchen', ja: 'キッチン', fr: 'Cuisine', es: 'Cocina',
    icon: ['M 0 -10 C 4.5 -4, 7 -0.5, 7 3 A 7 7 0 0 1 -7 3 C -7 0.5, -5 -1.5, -3.5 -4 C -2.5 -1.5, -1 -0.5, 0 -0.5 C 0.5 -4, 0 -7, 0 -10 Z']
  },
  {
    x: 850, y: 515, path: 'M 850 515 C 710 490, 640 400, 552 342',
    zh: '安防', zhCN: '安防', en: 'Security', ja: 'セキュリティ', fr: 'Sécurité', es: 'Seguridad',
    icon: [
      'M 0 -10 L 8.5 -6.5 V 0 C 8.5 5.5, 4.5 8.5, 0 10 C -4.5 8.5, -8.5 5.5, -8.5 0 V -6.5 Z',
      'M -3.2 0.4 L -0.8 3 L 3.6 -2'
    ]
  }
]

export default defineComponent({
  name: 'HomeLivingLines',
  setup() {
    const { locale } = useI18n()
    const root = ref<HTMLElement | null>(null)
    const paths = ref<SVGPathElement[]>([])
    const nodes = ref<SVGGElement[]>([])
    const dots = ref<SVGCircleElement[]>([])
    const halo = ref<SVGCircleElement | null>(null)

    const label = (d: Device) => {
      const l = locale.value
      if (l === 'zhCN') return d.zhCN
      if (l.startsWith('zh')) return d.zh
      if (l === 'ja' || l === 'fr' || l === 'es') return d[l]
      return d.en
    }

    let ctx: gsap.Context | null = null

    onMounted(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      ctx = gsap.context(() => {
        if (reduced) {
          // No motion: show the finished scene. Dots stay hidden — they are
          // only ever positioned by the motionPath tween, so revealing them
          // here stacked all seven at the SVG origin.
          gsap.set(paths.value, { strokeDasharray: 'none' })
          gsap.set(nodes.value, { opacity: 1, scale: 1 })
          gsap.set(dots.value, { opacity: 0 })
          return
        }

        // Prepare line drawing.
        paths.value.forEach((p) => {
          const len = p.getTotalLength()
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len })
        })
        gsap.set(nodes.value, { opacity: 0, scale: 0.6, transformOrigin: '50% 50%' })
        gsap.set(dots.value, { opacity: 0 })

        // Scrubbed build-up: lines draw, nodes pop, as the section scrolls through.
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root.value,
            start: 'top 72%',
            end: 'center 45%',
            scrub: 0.6
          }
        })
        tl.to(paths.value, { strokeDashoffset: 0, ease: 'none', stagger: 0.08 })
          .to(nodes.value, { opacity: 1, scale: 1, ease: 'back.out(1.6)', stagger: 0.06 }, '<0.15')

        // After the scene exists: quiet, endless life. Each wire carries a pulse
        // in its own colour; halo breathes. Paused off-screen so it costs nothing.
        const life = gsap.timeline({ repeat: -1, paused: true })
        dots.value.forEach((dot, i) => {
          life
            .to(
              dot,
              {
                motionPath: { path: paths.value[i], align: paths.value[i], alignOrigin: [0.5, 0.5] },
                opacity: 1,
                duration: 2.4,
                ease: 'power1.inOut'
              },
              i * 0.4
            )
            .to(dot, { opacity: 0, duration: 0.3 }, '>-0.3')
        })
        gsap.to(halo.value, {
          scale: 1.12,
          opacity: 0.25,
          transformOrigin: '50% 50%',
          duration: 2.2,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut'
        })

        ScrollTrigger.create({
          trigger: root.value,
          start: 'top 80%',
          onEnter: () => life.play(),
          onLeave: () => life.pause(),
          onEnterBack: () => life.play(),
          onLeaveBack: () => life.pause()
        })
      }, root.value as Element)
    })

    onUnmounted(() => {
      ctx?.revert()
    })

    return { locale, root, paths, nodes, dots, halo, devices: DEVICES, label }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/variables';
// Building-world palette (critique F2, 2026-12-20): terrazzo band, world ink, action for the hub.
$parchment: #e6e0d5;
$ink: #1c2430;
$ink-80: #4a525c;
$brand-orange-text: #c94f12;

.living-lines {
  background: $parchment;
  padding: clamp(56px, 8vw, 110px) var(--w-gutter) clamp(48px, 7vw, 90px);
  overflow: hidden;

  @media (max-width: 768px) {
    padding-top: 70px; padding-bottom: 56px;
  }
}

.ll-head {
  max-width: var(--w-max);
  margin: 0 auto 8px;
  text-align: left;
}

.ll-title {
  font-family: $display-font;
  font-weight: 600;
  font-size: var(--fs-h2);
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: $ink;
  margin: 10px 0 6px;
}

.ll-sub {
  font-size: clamp(1rem, 2.2vw, 1.3rem);
  color: $ink-80;
}

.ll-scene {
  display: block;
  width: min(var(--w-max), 100%);
  margin: 0 auto;
  height: auto;
}

// Ink wiring and nodes; the hub and the travelling pulses carry the one accent.
.ll-path {
  stroke: $ink;
  stroke-width: 2;
  stroke-linecap: round;
  opacity: 0.8;
}

.ll-dot {
  fill: $brand-orange-text;
}

.ll-node-ring {
  fill: none;
  stroke: $ink;
  stroke-width: 1.5;
  opacity: 0.4;
}

.ll-node-core {
  fill: #fff;
  stroke: $ink;
  stroke-width: 2;
}

.ll-glyph {
  fill: none;
  stroke: $ink;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ll-node-label {
  font-family: $display-font;
  font-size: 16px;
  font-weight: 600;
  fill: $ink;
  text-anchor: middle;
}

.ll-hub-halo {
  fill: rgba($brand-orange-text, 0.12);
}

.ll-hub-core {
  fill: $brand-orange-text;
}

.ll-hub-label {
  font-family: $display-font;
  font-size: 24px;
  font-weight: 600;
  fill: #fff;
  text-anchor: middle;
}

// Mobile legibility: the whole viewBox scales down to ~0.375x on a phone,
// leaving 16px labels at ~6px. Scale node/hub interiors back up around
// their own centres; the wiring layout itself is untouched.
@media (max-width: 768px) {
  .ll-node-inner {
    transform: scale(1.7);
  }

  .ll-hub-inner {
    transform: scale(1.35);
  }

  .ll-path {
    stroke-width: 3.5;
  }

  .ll-dot {
    r: 9;
  }
}
</style>
