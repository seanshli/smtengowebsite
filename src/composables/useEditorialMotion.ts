import { onMounted, onUnmounted, type Ref } from 'vue'
type Gsap = typeof import('gsap')['gsap']

/**
 * Editorial motion for content pages — one vocabulary, declared in markup:
 *
 *   data-reveal         element rises in once when it scrolls into view
 *   data-reveal-group   its direct children rise in with a stagger
 *   data-tag            section plate gets an `is-in` class (CSS draws its underline)
 *   data-parallax       element drifts up slightly as the page scrolls past it
 *   data-float          element breathes (slow vertical float) while on screen
 *   data-tilt           direct children tilt toward the pointer (hover + fine pointer only)
 *   .interfaces-table   rows cascade in, the ● markers pop
 *
 * Honors prefers-reduced-motion: nothing moves, everything is simply visible. Reveals are also
 * forgiving (design fix 2026-12-06): they start early (the element's top edge at 96% of the
 * viewport), never fall below 40% opacity, finish in 0.6 s, and a fail-safe settles anything still
 * pending shortly after load or after the visitor stops scrolling. Without IntersectionObserver
 * or JS the markup is simply visible, because nothing is hidden until this code runs.
 * Everything animates transform/opacity only and is torn down on unmount.
 */
export function useEditorialMotion(root: Ref<HTMLElement | null>) {
  let ctx: ReturnType<Gsap['context']> | null = null
  const cleanups: Array<() => void> = []

  let gone = false

  onMounted(async () => {
    const el = root.value
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches

    // gsap + ScrollTrigger load on demand so they stay out of the entry bundle.
    const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
    if (gone) return
    gsap.registerPlugin(ScrollTrigger)

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)

      if (reduced) {
        q('[data-tag]').forEach((t) => t.classList.add('is-in'))
        return
      }

      // Never hide content outright: a reveal starts from 40% opacity and a short rise.
      const rise = { y: 20, opacity: 0.4, duration: 0.6, ease: 'power3.out' }

      q('[data-reveal]').forEach((node) => {
        gsap.from(node, { ...rise, scrollTrigger: { trigger: node, start: 'top 96%', once: true } })
      })

      q('[data-reveal-group]').forEach((group) => {
        const kids = Array.from(group.children)
        if (!kids.length) return
        gsap.from(kids, { ...rise, y: 18, stagger: 0.06, scrollTrigger: { trigger: group, start: 'top 96%', once: true } })
      })

      q('[data-tag]').forEach((tag) => {
        ScrollTrigger.create({ trigger: tag, start: 'top 96%', once: true, onEnter: () => tag.classList.add('is-in') })
      })

      q('[data-parallax]').forEach((node) => {
        const amount = Number(node.getAttribute('data-parallax')) || 40
        gsap.to(node, {
          y: -amount,
          ease: 'none',
          scrollTrigger: { trigger: node, start: 'top bottom', end: 'bottom top', scrub: 0.8 }
        })
      })

      q('[data-float]').forEach((node) => {
        const tween = gsap.to(node, { y: '+=8', duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true })
        ScrollTrigger.create({
          trigger: node,
          start: 'top bottom',
          end: 'bottom top',
          onEnter: () => tween.play(),
          onEnterBack: () => tween.play(),
          onLeave: () => tween.pause(),
          onLeaveBack: () => tween.pause()
        })
      })

      q('.interfaces-table').forEach((table) => {
        const rows = table.querySelectorAll('tbody tr')
        const marks = table.querySelectorAll('.if-yes')
        gsap.from(rows, { opacity: 0.4, y: 12, duration: 0.5, stagger: 0.06, ease: 'power2.out', scrollTrigger: { trigger: table, start: 'top 94%', once: true } })
        gsap.from(marks, { scale: 0.5, opacity: 0.4, duration: 0.4, stagger: 0.03, ease: 'back.out(2)', transformOrigin: '50% 50%', scrollTrigger: { trigger: table, start: 'top 94%', once: true } })
      })

      if (finePointer) {
        q('[data-tilt]').forEach((group) => {
          Array.from(group.children).forEach((card) => {
            const c = card as HTMLElement
            const move = (e: PointerEvent) => {
              const r = c.getBoundingClientRect()
              const px = (e.clientX - r.left) / r.width - 0.5
              const py = (e.clientY - r.top) / r.height - 0.5
              gsap.to(c, { rotateY: px * 6, rotateX: -py * 6, transformPerspective: 900, duration: 0.5, ease: 'power2.out' })
            }
            const leave = () => gsap.to(c, { rotateY: 0, rotateX: 0, duration: 0.7, ease: 'power3.out' })
            c.addEventListener('pointermove', move)
            c.addEventListener('pointerleave', leave)
            cleanups.push(() => { c.removeEventListener('pointermove', move); c.removeEventListener('pointerleave', leave) })
          })
        })
      }
    }, el)

    // Fail-safe: whatever has not revealed itself 2.4 s after load, or 1.2 s after scrolling stops
    // (full-page captures, fast flings, a skipped trigger), is settled to its final state.
    const settle = () => {
      // Only what is on screen or above it: reveals further down still get their moment.
      q0('[data-reveal], [data-reveal-group] > *').forEach((n) => {
        if (n.getBoundingClientRect().top > window.innerHeight) return
        if (Number(getComputedStyle(n).opacity) < 0.99) gsap.to(n, { opacity: 1, y: 0, duration: 0.3, overwrite: 'auto' })
      })
    }
    const q0 = gsap.utils.selector(el)
    let idle: number | undefined
    const onScroll = () => { window.clearTimeout(idle); idle = window.setTimeout(settle, 1200) }
    window.addEventListener('scroll', onScroll, { passive: true })
    const boot = window.setTimeout(settle, 2400)
    cleanups.push(() => { window.removeEventListener('scroll', onScroll); window.clearTimeout(idle); window.clearTimeout(boot) })

    // Layout settles after images decode; make sure trigger positions are right.
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    cleanups.push(() => window.removeEventListener('load', refresh))
  })

  onUnmounted(() => {
    gone = true
    cleanups.forEach((fn) => fn())
    ctx?.revert()
  })
}
