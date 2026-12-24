import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { buildHtml, heroPreloadFor } from '../../scripts/prerender-meta.mjs'

const INDEX = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')

/** Run index.html's GTM bootstrap against a fake window and report what it did. */
function runGtm(opts: { webdriver?: boolean; search?: string; readyState?: string; stored?: string | null }) {
  const m = INDEX.match(/<script>(\(function \(w, d, s, l, i\)[\s\S]*?\}\)\(window, document, 'script', 'dataLayer', 'GTM-[A-Z0-9]+'\);)<\/script>/)
  expect(m, 'GTM bootstrap present').toBeTruthy()
  const listeners: Record<string, Array<() => void>> = {}
  const inserted: string[] = []
  const idle: Array<() => void> = []
  const store: Record<string, string> = opts.stored ? { smtengo_qa: opts.stored } : {}
  const win: Record<string, unknown> = {
    navigator: { webdriver: opts.webdriver ?? false },
    location: { search: opts.search ?? '' },
    addEventListener: (e: string, fn: () => void) => { (listeners[e] ||= []).push(fn) },
    removeEventListener: (e: string, fn: () => void) => { listeners[e] = (listeners[e] || []).filter((f) => f !== fn) },
    requestIdleCallback: (fn: () => void) => { idle.push(fn) },
  }
  const doc = {
    readyState: opts.readyState ?? 'loading',
    getElementsByTagName: () => [{ parentNode: { insertBefore: (el: { src: string }) => inserted.push(el.src) } }],
    createElement: () => ({}),
  }
  runInNewContext(m![1], {
    window: win, document: doc, URLSearchParams,
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v }, removeItem: (k: string) => { delete store[k] } },
  })
  return { listeners, inserted, idle, win }
}

describe('GTM is deferred', () => {
  it('inserts nothing during load, then loads on the first pointerdown', () => {
    const r = runGtm({})
    expect(r.inserted).toEqual([])
    r.listeners.pointerdown[0]()
    expect(r.inserted).toHaveLength(1)
    expect(r.inserted[0]).toContain('googletagmanager.com/gtm.js?id=GTM-')
    r.listeners.keydown?.forEach((f) => f())
    expect(r.inserted).toHaveLength(1) // only once
  })
  it('falls back to idle time after load when nobody interacts', () => {
    const r = runGtm({})
    r.listeners.load[0]()
    expect(r.inserted).toEqual([])
    r.idle[0]()
    expect(r.inserted).toHaveLength(1)
  })
  it('never loads for automated or ?qa=1 sessions', () => {
    expect(runGtm({ webdriver: true }).listeners.pointerdown).toBeUndefined()
    expect(runGtm({ search: '?qa=1' }).listeners.pointerdown).toBeUndefined()
    expect(runGtm({ stored: '1' }).listeners.pointerdown).toBeUndefined()
  })
  it('keeps Consent Mode defaults above the GTM snippet', () => {
    expect(INDEX.indexOf('Consent Mode v2 defaults')).toBeGreaterThan(-1)
    expect(INDEX.indexOf('Consent Mode v2 defaults')).toBeLessThan(INDEX.indexOf('GTM-PBH3CKR5'))
  })
  it('loads Google Fonts after the page has loaded, never in the head (about 1 MB of slices on a first visit)', () => {
    // Only the <noscript> copy may name the stylesheet in index.html.
    const outsideNoscript = INDEX.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
    expect(outsideNoscript).not.toMatch(/<link[^>]*fonts\.googleapis\.com\/css2/)
    expect(INDEX).toMatch(/<noscript><link[^>]*fonts\.googleapis\.com\/css2[^>]*rel="stylesheet"/)
    const MAIN = readFileSync(resolve(__dirname, '../main.ts'), 'utf-8')
    expect(MAIN).toContain("addEventListener('load', addFont")
  })
})

describe('shell performance hints', () => {
  const T = '<html><head><title>x</title></head><body><div id="app"></div></body></html>'
  it('preloads the hero image on / and solution pages only', () => {
    expect(heroPreloadFor('/')).toContain('fetchpriority="high"')
    expect(heroPreloadFor('/')).toContain('imagesrcset=')
    expect(heroPreloadFor('/solutions/home')).toContain('as="image"')
    expect(heroPreloadFor('/contact')).toBe('')
  })
  it('modulepreloads the locale chunk and stays idempotent', () => {
    const once = buildHtml(T, '/', 'en', 'en-abc123.js')
    expect(once).toContain('<link rel="modulepreload" href="/assets/en-abc123.js" data-prerender />')
    const twice = buildHtml(once, '/', 'en', 'en-abc123.js')
    expect(twice.match(/rel="modulepreload"/g)).toHaveLength(1)
    // Home carries a media pair: the 4:3 phone crop and the full photo, each exactly once after a second pass.
    expect(twice.match(/rel="preload" as="image"/g)).toHaveLength(2)
    expect(twice.match(/hero-building-dusk-m-1080\.webp/g)).toHaveLength(1)
    expect(twice).toContain('media="not all and (max-width: 767px) and (orientation: portrait)"')
    expect(buildHtml(T, '/solutions/home', 'zh', '').match(/rel="preload" as="image"/g)).toHaveLength(1)
    expect(buildHtml(T, '/', 'zh', '')).not.toContain('modulepreload')
  })

  it('preloads the home view chunks from the shell, once, and only on home', () => {
    const assets = { js: ['assets/index-view.js', 'assets/DeskQa-x.js'], css: ['assets/index-view.css'] }
    const once = buildHtml(T, '/', 'zh', '', assets)
    expect(once).toContain('<link rel="modulepreload" href="/assets/index-view.js" data-prerender />')
    expect(once).toContain('<link rel="stylesheet" crossorigin href="/assets/index-view.css" data-prerender />')
    expect(once).not.toContain('rel="preload" as="style"')
    const twice = buildHtml(once, '/', 'zh', '', assets)
    expect(twice.match(/rel="modulepreload"/g)).toHaveLength(2)
    expect(twice.match(/index-view\.css/g)).toHaveLength(1)
    expect(buildHtml(once, '/contact', 'zh', '', null)).not.toContain('index-view')
  })
})
