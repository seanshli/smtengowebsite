import { beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { defineComponent, h } from 'vue'
import { i18n, changeLocale } from '@/i18n'
import { routes } from '@/router/routes'
import solutions from '@/data/solutions.json'
// @ts-expect-error -- plain .mjs build script
import { ROUTES, PREFIXES, LANGS, shellBodyHtml } from '../../scripts/prerender-meta.mjs'

// The UMD build of the count-up widget needs a global Vue; the headline does not.
vi.mock('vue-countup-v3', () => ({ default: { name: 'CountUp', render: () => null } }))

// The prerendered shell is what visitors and crawlers see before Vue mounts. Its <h1> must be the
// page's own <h1>, otherwise the headline visibly changes a few seconds into the visit (design
// finding 2026-12-06). This mounts the real views and compares headline and lede with the shell.
beforeAll(() => {
  const w = window as any
  w.matchMedia = w.matchMedia || ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
  class IO { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } }
  w.IntersectionObserver = w.IntersectionObserver || IO
  w.ResizeObserver = w.ResizeObserver || IO
  w.scrollTo = () => {}
  ;(w.SVGElement.prototype as any).getTotalLength = () => 100
  ;(w.SVGElement.prototype as any).getPointAtLength = () => ({ x: 0, y: 0 })
  ;(HTMLElement.prototype as any).scrollIntoView = () => {}
})

const text = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
const shellDoc = (route: string, lang: string) => {
  const d = document.implementation.createHTMLDocument('')
  d.body.innerHTML = shellBodyHtml(route, lang)
  return d
}

const LOCALE_OF: Record<string, string> = { zh: 'zh', zhCN: 'zhCN', en: 'en' }
async function mountAt(path: string, locale: string) {
  await changeLocale(LOCALE_OF[locale] as any)
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(path)
  await router.isReady()
  const wrapper = mount(defineComponent({ render: () => h(RouterView) }), { global: { plugins: [router, i18n] } })
  await flushPromises()
  await new Promise((r) => setTimeout(r, 30))
  await flushPromises()
  return wrapper
}

// Every content route, plus a sample of case pages (a home-style, a filled-in and a no-details case).
const ROUTE_LIST = [...(Object.keys(ROUTES) as string[]), '/cases/5', '/cases/15', '/cases/25']

describe('prerendered shell content equals the hydrated page', () => {
  it.each(ROUTE_LIST.flatMap((r) => (LANGS as string[]).map((l) => [r, l])))('%s [%s]: same <h1> and a lede that the page shows', async (route: string, lang: string) => {
    const prefix = (PREFIXES as Record<string, string>)[lang]
    const path = `${prefix}${route === '/' ? '' : route}` || '/'
    const w = await mountAt(path, lang)
    const pageH1 = w.element.querySelector('h1')
    expect(pageH1, `no <h1> rendered on ${path}`).not.toBeNull()
    const doc = shellDoc(route, lang)
    const shellH1s = doc.querySelectorAll('h1')
    expect(shellH1s.length).toBe(1)
    expect(text(shellH1s[0])).toBe(text(pageH1))
    // Lede: the first paragraph of the shell appears verbatim in the page.
    const lede = text(doc.querySelector('h1 + p'))
    if (lede) expect(text(w.element)).toContain(lede)
    w.unmount()
  }, 30_000) // mounting a full route cold (home pulls in every section) can exceed the 5 s default on a busy machine
})

describe('shell content is real and substantial', () => {
  it('home and solution shells carry the section headings and the visible Q&A', () => {
    const home = shellDoc('/', 'zh')
    expect(home.querySelectorAll('h2').length).toBeGreaterThanOrEqual(7)
    // the general questions only: each solution shell carries its own (critique F18)
    expect([...home.querySelectorAll('h3')].map((h: any) => text(h))).toEqual(
      solutions.qa.items.filter((q: any) => q.area === 'general').map((q: any) => q.q.zh)
    )
    const care = shellDoc('/solutions/care', 'en')
    expect(care.querySelectorAll('h3').length).toBeGreaterThanOrEqual(2)
    expect(text(care.body)).not.toMatch(/hospital|diagnos(?!is\b)/i)
  })
  // Readers without JavaScript got one tagline on the seven About pages (search review 2026-12-25).
  const squash = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, '')
  it.each(['/guides/choosing-community-system', '/guides/fresh-air-and-dehumidifying', '/guides/smart-home-renovation', '/core', '/brand', '/mission', '/team', '/enviro', '/vision', '/ecosystem'].flatMap((r) => (LANGS as string[]).map((l) => [r, l])))('%s [%s]: the shell carries the page body, and only text the page shows', async (route: string, lang: string) => {
    const doc = shellDoc(route, lang)
    const bits = [...doc.querySelectorAll('section h2, section p, section .pf-list li, section caption, section th, section td')].map((e) => squash(e))
    expect(bits.length).toBeGreaterThanOrEqual(4)
    expect(bits.every(Boolean)).toBe(true)
    const w = await mountAt(`${(PREFIXES as Record<string, string>)[lang]}${route}`, lang)
    const shown = squash(w.element as Element)
    for (const b of bits) expect(shown).toContain(b)
    w.unmount()
  }, 30_000)
  it.each(['zh', 'zhCN', 'en'])('[%s] home shell has well over the 340 characters it shipped with', (lang) => {
    expect(text(shellDoc('/', lang).body).length).toBeGreaterThan(900)
  })
})
