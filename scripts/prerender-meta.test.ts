import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildHtml, jsonLdFor } from './prerender-meta.mjs'
import { buildSitemap } from './sitemap.mjs'
// @ts-expect-error -- plain .mjs build script, no type declarations for these exports
import { ROUTES, PREFIXES, LANGS } from './prerender-meta.mjs'
import { LOCALE_PREFIXES } from '../src/utils/localePaths'
import { zhCNLocale } from '../src/locale/zhCN'
import { traditionalIn } from '../src/locale/scriptPurity'
import { rawMessageIn } from '../src/utils/rawMessage'

// Minimal stand-in for index.html: the tags the prerenderer rewrites, in the
// order they appear in the real shell.
const TEMPLATE = `<!doctype html>
<html lang="zh-Hant">
<head>
  <title>x</title>
  <meta name="description" content="x" />
  <meta property="og:title" content="x" />
  <meta property="og:url" content="x" />
  <link rel="canonical" href="https://www.smtengo.com/" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:description" content="x" />
  <meta name="twitter:title" content="x" />
  <meta name="twitter:image" content="x" />
</head>
<body><div id="app"></div></body>
</html>`

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length

describe('prerender crawlable fallback content', () => {
  it('zh /product shell has exactly one h1 and a nav to every route', () => {
    const html = buildHtml(TEMPLATE, '/product', 'zh')
    expect(count(html, /<h1>/g)).toBe(1)
    expect(html).toContain('<h1>AI 智慧家居全能管家</h1>')
    expect(html).toContain('href="/tutorial"')
    expect(html).toContain('<div id="app"><!--prerender:fallback-->')
    expect(html).toContain('href="https://apps.apple.com/tw/app/id6680188565"')
    expect(html).toContain('href="https://shoph5.smtengo.com/"')
    expect(html).toContain('href="/knowledge-base.md"')
  })
  it('en /product shell prefixes nav hrefs with /en and links the root as /en', () => {
    const html = buildHtml(TEMPLATE, '/product', 'en')
    expect(html).toContain('href="/en/tutorial"')
    expect(html).toContain('<a href="/en">')
    expect(html).not.toContain('href="/tutorial"')
    expect(html).toContain('<h1>The All-in-One AI Home Manager</h1>')
  })
  it('is idempotent: a second pass over a generated shell leaves one fallback block and one style', () => {
    const first = buildHtml(TEMPLATE, '/product', 'zh')
    const second = buildHtml(first, '/contact', 'en')
    expect(count(second, /<!--prerender:fallback-->/g)).toBe(1)
    expect(count(second, /<!--\/prerender:fallback-->/g)).toBe(1)
    expect(count(second, /<style data-prerender>/g)).toBe(1)
    expect(count(second, /<h1>/g)).toBe(1)
    expect(second).toContain('<h1>Tell us what you need</h1>')
    expect(second).not.toContain('<h1>產品介紹</h1>')
  })
  it('never mentions Tuya, 塗鴉 or Alexa', () => {
    for (const lang of ['zh', 'en']) {
      const html = buildHtml(TEMPLATE, '/', lang)
      const block = html.slice(html.indexOf('<!--prerender:fallback-->'), html.indexOf('<!--/prerender:fallback-->'))
      expect(block.length).toBeGreaterThan(100)
      expect(block).not.toMatch(/Tuya|塗鴉|Alexa/i)
    }
  })
})

describe('prerender structured data (AI-SEO)', () => {
  it('/tutorial shells carry a FAQPage and a HowTo list, in the shell language', () => {
    const zh = buildHtml(TEMPLATE, '/tutorial', 'zh')
    // Organization + WebSite + FAQPage + ItemList(HowTo) + BreadcrumbList
    expect(count(zh, /<script[^>]*data-prerender/g)).toBe(5)
    expect(zh).toContain('"@type":"FAQPage"')
    expect(zh).toContain('"@type":"HowTo"')
    expect(zh).toContain('#howto-device')
    const en = buildHtml(TEMPLATE, '/tutorial', 'en')
    expect(en).toContain('https://www.smtengo.com/en/tutorial#howto-device')
    // markdown never leaks into schema text
    expect(zh).not.toMatch(/data-prerender>[^<]*\]\(/)
  })
  it('the app appears as a MobileApplication on / and /product with both store URLs and the listed name', () => {
    for (const route of ['/', '/product']) {
      const blocks = jsonLdFor(route, 'en')
      const app = blocks.find((b: any) => b['@type'] === 'MobileApplication') as any
      expect(app.name).toBe('enGo智慧管家')
      expect(app.installUrl).toEqual(expect.arrayContaining(['https://apps.apple.com/tw/app/id6680188565', 'https://play.google.com/store/apps/details?id=tw.smtengo.engohome.android']))
    }
    expect(jsonLdFor('/cases', 'zh').map((b: any) => b['@type'])).toEqual(['Organization', 'WebSite', 'CollectionPage', 'BreadcrumbList'])
  })
  it('enGo 安購商城 appears as an OnlineStore on / and /product (own site, owned by the company), and the product meta names it', () => {
    for (const route of ['/', '/product']) for (const lang of ['zh', 'en']) {
      const store = jsonLdFor(route, lang).find((b: any) => b['@type'] === 'OnlineStore') as any
      expect(store.url).toBe('https://shoph5.smtengo.com/')
      expect(store.name).toBe(lang === 'en' ? 'enGo Shop' : 'enGo 安購商城')
      expect(store.parentOrganization.name).toBe(lang === 'en' ? 'Smart enGo Home Technology Corp.' : '智管家科技股份有限公司')
      expect(store.description).not.toMatch(/合併|轉移|收購/)
    }
    expect(jsonLdFor('/cases', 'zh').find((b: any) => b['@type'] === 'OnlineStore')).toBeUndefined()
    const html = buildHtml(TEMPLATE, '/product', 'zh')
    expect(html).toMatch(/<title>[^<]*enGo 商城/)
    expect(count(html, /"@type":"OnlineStore"/g)).toBe(1)
  })
  it('the postbuild pass does not duplicate structured data', () => {
    const first = buildHtml(TEMPLATE, '/tutorial', 'zh')
    const second = buildHtml(first, '/', 'zh')
    // Organization + WebSite + the home page's MobileApplication + OnlineStore + prospect-Q&A FAQPage; the tutorial's FAQ is gone
    expect(count(second, /<script[^>]*data-prerender/g)).toBe(5)
    expect(count(second, /"FAQPage"/g)).toBe(1)
    expect(second).not.toContain('如何新增裝置')
  })
})

describe('prerender buildHtml', () => {
  it('adds exactly one twitter:description on a fresh template', () => {
    const html = buildHtml(TEMPLATE, '/product', 'en')
    expect(count(html, /twitter:description/g)).toBe(1)
    expect(html).toContain('<html lang="en"')
    expect(html).toContain('href="https://www.smtengo.com/en/product"')
  })

  it('is idempotent: the postbuild pass re-reading a generated shell does not duplicate meta', () => {
    // First pass writes dist/index.html; second pass (npm postbuild) reads it back.
    const first = buildHtml(TEMPLATE, '/', 'zh')
    const second = buildHtml(first, '/contact', 'zh')
    expect(count(second, /twitter:description/g)).toBe(1)
    expect(count(second, /rel="canonical"/g)).toBe(1)
    expect(count(second, /hreflang="zh-Hant"/g)).toBe(1)
    expect(count(second, /hreflang="en"/g)).toBe(1)
    expect(count(second, /hreflang="x-default"/g)).toBe(1)
    // and the second route's own meta won, not the home page's
    expect(second).toContain('href="https://www.smtengo.com/contact"')
    expect(second).not.toContain('twitter:description content="enGo理家')
  })
})

describe('brand: enGo is the official name (Sean, 2026-11-09)', () => {
  // 智管家 stays only in the legal entity (智管家科技股份有限公司), the enGo 安購商城
  // product name and the App Store listing name. The unsupported 「第一品牌」
  // superlative is gone from every title.
  const files = ['index.html', 'scripts/prerender-meta.mjs', 'src/locale/zh.ts', 'src/locale/zhCN.ts', 'src/locale/en.ts', 'src/utils/seo.ts']
  it.each(files)('%s has no 「第一品牌」 claim and no "enGo智管家" brand in titles', async (f) => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(f, 'utf-8')
    expect(src).not.toMatch(/第一品牌/)
    expect(src).not.toMatch(/Leading AIot/)
    expect(src).not.toMatch(/title[^\n]*enGo ?智管家/i)
  })
  it('every zh and en route title carries the enGo brand', () => {
    for (const route of ['/', '/product', '/packages', '/contact']) {
      for (const loc of ['zh', 'en'] as const) {
        const html = buildHtml(TEMPLATE, route, loc)
        expect(html, `${loc} ${route}`).toMatch(/<title>[^<]*enGo/)
      }
    }
  })
})

// ---- /zh-cn: Simplified Chinese gets its own indexable URLs (2026-11-11) -------------------------------
const BASE = 'https://www.smtengo.com'
const routes = Object.keys(ROUTES as Record<string, unknown>)
const urlOf = (route: string, lang: 'zh' | 'zhCN' | 'en') =>
  BASE + LOCALE_PREFIXES[lang] + (route === '/' && LOCALE_PREFIXES[lang] ? '' : route)
const linkTags = (html: string) => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)].map((m) => [m[1], m[2]])

describe('/zh-cn shells', () => {
  it('prerender prefixes match the router/util prefixes, and every locale has a shell', () => {
    expect(PREFIXES).toEqual(LOCALE_PREFIXES)
    expect([...LANGS].sort()).toEqual(['en', 'zh', 'zhCN'])
  })

  it.each(routes)('%s: zh, zh-cn and en shells exist, are self-canonical and carry the full 4-entry hreflang set', (route) => {
    for (const lang of ['zh', 'zhCN', 'en'] as const) {
      const html = buildHtml(TEMPLATE, route, lang)
      expect(count(html, /rel="canonical"/g)).toBe(1)
      expect(html).toContain(`<link rel="canonical" href="${urlOf(route, lang)}" />`)
      expect(linkTags(html)).toEqual([
        ['zh-Hant', urlOf(route, 'zh')],
        ['zh-Hans', urlOf(route, 'zhCN')],
        ['en', urlOf(route, 'en')],
        ['x-default', urlOf(route, 'zh')]
      ])
      expect(html).toContain(`<meta property="og:url" content="${urlOf(route, lang)}" />`)
    }
  })

  it('declares html lang zh-Hans and og:locale zh_CN (script subtags, like the zh-Hant / en shells)', () => {
    const html = buildHtml(TEMPLATE, '/product', 'zhCN')
    expect(html).toContain('<html lang="zh-Hans"')
    expect(html).toContain('<meta property="og:locale" content="zh_CN" />')
    expect(html).toContain('<main class="pf" lang="zh-Hans">')
    expect(buildHtml(TEMPLATE, '/product', 'zh')).toContain('<html lang="zh-Hant"')
    expect(buildHtml(TEMPLATE, '/product', 'zh')).toContain('content="zh_TW"')
  })

  it('fallback content is Simplified and links stay inside /zh-cn', () => {
    const html = buildHtml(TEMPLATE, '/product', 'zhCN')
    expect(count(html, /<h1>/g)).toBe(1)
    expect(html).toContain('<h1>AI 智慧家居全能管家</h1>')
    expect(html).toContain('href="/zh-cn/tutorial"')
    expect(html).toContain('<a href="/zh-cn">')
    expect(html).not.toContain('href="/tutorial"')
    expect(html).not.toContain('href="/en/')
    const block = html.slice(html.indexOf('<!--prerender:fallback-->'), html.indexOf('<!--/prerender:fallback-->'))
    expect(traditionalIn(block)).toEqual([])
  })

  it.each(routes)('%s: zh-cn title and description come from the zhCN locale and are free of Traditional-only characters', (route) => {
    const key = route === '/' ? 'home' : ({ '/guides/choosing-community-system': 'guideCommunitySystem', '/guides/fresh-air-and-dehumidifying': 'guideFreshAir', '/guides/smart-home-renovation': 'guideRenovation' } as Record<string, string>)[route] ?? route.slice(1)
    const [title, desc] = (ROUTES as any)[route].zhCN as [string, string]
    // Solution pages are titled from src/data/solutions.json (see seoParity.test.ts), not seo.*.
    if (!route.startsWith('/solutions/')) {
      expect(rawMessageIn(zhCNLocale, `seo.${key}.title`)).toBe(title)
      expect(rawMessageIn(zhCNLocale, `seo.${key}.description`)).toBe(desc)
    }
    expect(traditionalIn(title + desc)).toEqual([])
    const html = buildHtml(TEMPLATE, route, 'zhCN')
    expect(html).toContain(`<title>${title.replace(/&/g, '&amp;')}</title>`)
  })

  it('structured data on /zh-cn shells is Simplified and points at /zh-cn', () => {
    const blocks = jsonLdFor('/product', 'zhCN') as any[]
    const store = blocks.find((b) => b['@type'] === 'OnlineStore')
    expect(store.name).toBe('enGo 安购商城')
    expect(store.sameAs).toEqual([`${BASE}/zh-cn/product#shop`])
    expect(traditionalIn(JSON.stringify(blocks))).toEqual([])
    const tut = buildHtml(TEMPLATE, '/tutorial', 'zhCN')
    expect(tut).toContain(`${BASE}/zh-cn/tutorial#howto-device`)
  })

  it('the postbuild re-read of a generated zh-cn shell does not duplicate hreflang or leak the previous route', () => {
    const first = buildHtml(TEMPLATE, '/', 'zhCN')
    const second = buildHtml(first, '/contact', 'zhCN')
    expect(count(second, /hreflang=/g)).toBe(4)
    expect(count(second, /rel="canonical"/g)).toBe(1)
    expect(second).toContain(`href="${BASE}/zh-cn/contact"`)
  })
})

describe('sitemap.xml lists /zh-cn', () => {
  // Generated at build (scripts/sitemap.mjs); lastmod is covered in scripts/sitemap.test.ts.
  const xml = buildSitemap(() => '2026-01-01')
  const entries = xml.split('<url>').slice(1).map((b) => ({
    loc: /<loc>(.*?)<\/loc>/.exec(b)![1],
    alts: [...b.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((m) => [m[1], m[2]])
  }))

  it.each(routes)('%s: each language URL appears exactly once, each with the 4 alternates', (route) => {
    for (const lang of ['zh', 'zhCN', 'en'] as const) {
      const loc = urlOf(route, lang)
      const hits = entries.filter((e) => e.loc === loc)
      expect(hits.length, loc).toBe(1)
      expect(hits[0].alts).toEqual([
        ['zh-Hant', urlOf(route, 'zh')],
        ['zh-Hans', urlOf(route, 'zhCN')],
        ['en', urlOf(route, 'en')],
        ['x-default', urlOf(route, 'zh')]
      ])
    }
  })

  it('has no duplicate <loc> and no uppercase /zh-CN URL', () => {
    const locs = entries.map((e) => e.loc)
    expect(new Set(locs).size).toBe(locs.length)
    expect(locs.filter((l) => /zh-cn/i.test(l)).every((l) => l.includes('/zh-cn'))).toBe(true)
  })
})

describe('vercel.json and llms.txt', () => {
  const vercel = JSON.parse(readFileSync(resolve(__dirname, '../vercel.json'), 'utf-8'))
  it('has a rewrite to the static shell for every /en shell route that has one, mirrored for /zh-cn', () => {
    const rewrites = vercel.rewrites.map((r: any) => [r.source, r.destination])
    const en = rewrites.filter(([s]: string[]) => s === '/en' || s.startsWith('/en/'))
    expect(en.length).toBeGreaterThan(5)
    for (const [src, dest] of en) {
      const z = src.replace(/^\/en/, '/zh-cn')
      expect(rewrites).toContainEqual([z, dest.replace(/^\/en/, '/zh-cn')])
    }
  })
  it('301-redirects /zh-hans to /zh-cn and leaves the host redirects alone', () => {
    const red = vercel.redirects
    expect(red).toContainEqual({ source: '/zh-hans', destination: '/zh-cn', permanent: true })
    expect(red).toContainEqual({ source: '/zh-hans/:path*', destination: '/zh-cn/:path*', permanent: true })
    expect(red.filter((r: any) => r.has?.[0]?.type === 'host').map((r: any) => r.has[0].value)).toEqual(['web.smtengo.com', 'w2.smtengo.com'])
  })
  it('llms.txt points to the Simplified Chinese version under /zh-cn', () => {
    expect(readFileSync(resolve(__dirname, '../public/llms.txt'), 'utf-8')).toContain('https://www.smtengo.com/zh-cn')
  })
})

describe('prospect Q&A structured data (facelift 2026-11-24)', () => {
  const faqOf = (route: string, lang: string) => jsonLdFor(route, lang).find((b: any) => b['@type'] === 'FAQPage')
  it('each question is marked up on one page only: general ones on home, the rest on their solution (F18)', () => {
    const qa = JSON.parse(readFileSync(resolve(__dirname, '../src/data/solutions.json'), 'utf-8')).qa.items
    const pages = ['/', '/solutions/home', '/solutions/care', '/solutions/building', '/solutions/shop', '/solutions/integration']
    expect(faqOf('/', 'zh').mainEntity).toHaveLength(qa.filter((q: any) => q.area === 'general').length)
    const names = pages.flatMap((r) => faqOf(r, 'zh').mainEntity.map((q: any) => q.name))
    expect(names).toHaveLength(qa.length)
    expect(new Set(names).size).toBe(qa.length)
    const care = faqOf('/solutions/care', 'en').mainEntity
    expect(care).toHaveLength(qa.filter((q: any) => q.area === 'care').length)
    expect(JSON.stringify(care)).not.toMatch(/hospital|醫院|diagnos(?!is\b)/i)
  })
  it('the building and home shells link their real projects in the page language', () => {
    const tpl = readFileSync(resolve(__dirname, '../index.html'), 'utf-8')
    const building = buildHtml(tpl, '/solutions/building', 'zh')
    expect(building).toContain('<a href="/cases/25">')
    expect(building).toContain('宏盛心')
    expect(building).toContain('目前接受試點')
    expect(buildHtml(tpl, '/solutions/home', 'en')).toContain('<a href="/en/cases/5">')
  })
})

describe('share images (2026-11-24)', () => {
  it('each solution shell previews its own room image; other pages keep the default', () => {
    const html = buildHtml(readFileSync(resolve(__dirname, '../index.html'), 'utf-8'), '/solutions/care', 'zh')
    expect(html).toContain('<meta property="og:image" content="https://www.smtengo.com/images/og/solution-care.jpg" />')
    expect(html).toContain('<meta name="twitter:image" content="https://www.smtengo.com/images/og/solution-care.jpg" />')
    expect(buildHtml(html, '/', 'zh')).toContain('<meta property="og:image" content="https://www.smtengo.com/og-image-1200x630.jpg" />')
    for (const id of ['home', 'care', 'building', 'shop', 'integration']) {
      expect(readFileSync(resolve(__dirname, `../public/images/og/solution-${id}.jpg`)).subarray(0, 2).toString('hex')).toBe('ffd8')
    }
  })
})

// ---- structured data per locale, breadcrumbs and page types (audit 2026-12-06) -------------------------
describe('Organization / WebSite structured data is localized per shell', () => {
  const blockOf = (route: string, lang: string, type: string) => (jsonLdFor(route, lang) as any[]).find((b) => b['@type'] === type)
  it('/en, /zh-cn and / carry different descriptions, each in its own language, and the legal name stays Chinese', () => {
    const org = (l: string) => blockOf('/', l, 'Organization')
    expect(org('en').description).toBe((ROUTES as any)['/'].en[1])
    expect(org('zhCN').description).toBe((ROUTES as any)['/'].zhCN[1])
    expect(org('zh').description).toBe((ROUTES as any)['/'].zh[1])
    expect(new Set(['zh', 'zhCN', 'en'].map((l) => org(l).description)).size).toBe(3)
    expect(org('en').description).not.toMatch(/[一-鿿]/)
    for (const l of ['zh', 'zhCN', 'en']) {
      expect(org(l).legalName).toBe('智管家科技股份有限公司')
      expect(org(l).alternateName).toContain('Smart enGo Home Technology Corp.')
    }
    expect(traditionalIn(JSON.stringify(jsonLdFor('/', 'zhCN')))).toEqual([])
  })
  it('WebSite and OnlineStore declare the shell language', () => {
    expect(blockOf('/', 'en', 'WebSite').inLanguage).toBe('en')
    expect(blockOf('/', 'zhCN', 'WebSite').inLanguage).toBe('zh-Hans')
    expect(blockOf('/', 'zh', 'WebSite').inLanguage).toBe('zh-Hant')
    expect(blockOf('/', 'en', 'WebSite').url).toBe(`${BASE}/en`)
    expect(blockOf('/product', 'en', 'OnlineStore').inLanguage).toBe('en')
    expect(blockOf('/product', 'zhCN', 'OnlineStore').inLanguage).toBe('zh-Hans')
  })
  it('the static Chinese Organization / WebSite in index.html is replaced, never duplicated, on every shell', () => {
    const template = TEMPLATE.replace('</head>', '<script type="application/ld+json">{"@type":"Organization","description":"中文"}</script>\n<script type="application/ld+json">{"@type":"WebSite"}</script>\n</head>')
    for (const lang of ['zh', 'zhCN', 'en']) {
      const html = buildHtml(template, '/contact', lang)
      expect(count(html, /"@type":"Organization"[^}]*"@id"/g)).toBeGreaterThanOrEqual(1)
      expect(count(html, /<script type="application\/ld\+json">/g)).toBe(0) // only data-prerender blocks remain
      expect(count(html, /"@type":"WebSite"/g)).toBe(1)
    }
    const twice = buildHtml(buildHtml(template, '/contact', 'en'), '/cases', 'zhCN')
    expect(count(twice, /"@type":"WebSite"/g)).toBe(1)
  })
})

describe('BreadcrumbList, CollectionPage and ContactPage', () => {
  const find = (route: string, lang: string, type: string) => (jsonLdFor(route, lang) as any[]).find((b) => b['@type'] === type)
  it('solution pages: enGo / Solutions / <area>, the same three crumbs solution.vue prints', () => {
    const c = find('/solutions/care', 'en', 'BreadcrumbList')
    expect(c.itemListElement.map((i: any) => i.name)).toEqual(['enGo', 'Solutions', 'Care'])
    expect(c.itemListElement.map((i: any) => i.item)).toEqual([`${BASE}/en`, `${BASE}/en/solutions/home`, `${BASE}/en/solutions/care`])
    expect(c.itemListElement.map((i: any) => i.position)).toEqual([1, 2, 3])
    expect(find('/solutions/shop', 'zhCN', 'BreadcrumbList').itemListElement[1].name).toBe('解决方案')
  })
  it('other nested pages get enGo > page; the home page has none', () => {
    expect(find('/', 'zh', 'BreadcrumbList')).toBeUndefined()
    for (const r of ['/tutorial', '/legal', '/cases', '/contact', '/packages', '/product']) {
      const c = find(r, 'zh', 'BreadcrumbList')
      expect(c.itemListElement).toHaveLength(2)
      expect(c.itemListElement[1].item).toBe(`${BASE}${r}`)
    }
  })
  it('/cases is a CollectionPage and /contact a ContactPage, with the published phone and hours only', () => {
    const cases = find('/cases', 'en', 'CollectionPage')
    expect(cases.url).toBe(`${BASE}/en/cases`)
    expect(cases.inLanguage).toBe('en')
    expect(cases.description).toBe((ROUTES as any)['/cases'].en[1])
    const contact = find('/contact', 'zhCN', 'ContactPage')
    expect(contact.url).toBe(`${BASE}/zh-cn/contact`)
    const cp = contact.mainEntity.contactPoint
    expect(cp.telephone).toBe('+886-2-27510218')
    expect(cp.hoursAvailable).toMatchObject({ opens: '09:00', closes: '18:00', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] })
    expect(JSON.stringify(contact)).not.toMatch(/@smtengo\.com/)
  })
  it('every shell prints each block as valid JSON with no stray "<"', () => {
    for (const route of routes) for (const lang of ['zh', 'zhCN', 'en']) {
      const html = buildHtml(TEMPLATE, route, lang)
      for (const m of html.matchAll(/<script type="application\/ld\+json" data-prerender>([\s\S]*?)<\/script>/g)) expect(() => JSON.parse(m[1])).not.toThrow()
    }
  })
})

describe('case pages get their own shells, builders and showrooms named, homes anonymous (2026-12-24)', () => {
  // @ts-expect-error -- plain .mjs build script
  const load = () => import('./prerender-meta.mjs') as Promise<any>
  const BASE = 'https://www.smtengo.com'
  // Private homes stay anonymous: building and person names and street addresses never appear.
  const NAMES = /惠宇|大聚|國泰|国泰|Cathay|Huayu|Ricky|光復路|光复路|中清路|\bTain\b/
  // Builder developments are named (Sean, 2026-12-24: brand recognition), each only on its own case. "Hung Sheng" is
  // the company's registered English spelling (TWSE 2534), so the old "Hong Sheng" must not come back.
  const BUILDERS = { '/cases/25': /宏盛|Hung Sheng/, '/cases/26': /昌益南青山|Chang Yi Nan Qing Shan/ } as Record<string, RegExp>
  // The two partner showrooms (cases 23 and 24) are named (Sean, 2026-12-24); no other case may name a partner.
  const PARTNERS = /合野|大雅|Heye|He-Ye|Taya|Daya/
  const SHOWROOMS = ['/cases/23', '/cases/24']
  const bodyText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

  it('every case and language has a title, description and canonical of its own, not the home page', async () => {
    const { CASE_ROUTES, CASES } = await load()
    expect(Object.keys(CASE_ROUTES).length).toBe(CASES.length)
    for (const route of Object.keys(CASE_ROUTES)) for (const lang of ['zh', 'zhCN', 'en']) {
      const html = buildHtml(TEMPLATE, route, lang)
      const [title, desc] = CASE_ROUTES[route][lang]
      expect(title).not.toBe((ROUTES as any)['/'][lang][0])
      expect(desc.length, `${route} ${lang} description`).toBeGreaterThan(15)
      expect(html).toContain(`<title>${title.replace(/&/g, '&amp;')}</title>`)
      const prefix = (PREFIXES as any)[lang]
      expect(html).toContain(`<link rel="canonical" href="${BASE}${prefix}${route}" />`)
      expect(html).toContain(`hreflang="zh-Hans" href="${BASE}/zh-cn${route}"`)
      expect(count(html, /<h1>/g)).toBe(1)
    }
  })

  it('no private home is identified by building, person or street name; builder developments and the two partner showrooms are named', async () => {
    const { CASE_ROUTES } = await load()
    for (const route of [...Object.keys(CASE_ROUTES), '/cases', '/contact']) for (const lang of ['zh', 'zhCN', 'en']) {
      expect(buildHtml(TEMPLATE, route, lang), `${route} ${lang}`).not.toMatch(NAMES)
    }
    const cases = JSON.parse(readFileSync(resolve(__dirname, '../src/data/cases.json'), 'utf-8')) as { id: number }[]
    for (const c of cases) {
      const raw = JSON.stringify(c)
      expect(raw, `case ${c.id}`).not.toMatch(NAMES)
      if (!SHOWROOMS.includes(`/cases/${c.id}`)) expect(raw, `case ${c.id}`).not.toMatch(PARTNERS)
    }
    for (const route of SHOWROOMS) expect(CASE_ROUTES[route].zh[0]).toMatch(PARTNERS)
    for (const [route, name] of Object.entries(BUILDERS)) {
      for (const lang of ['zh', 'zhCN', 'en']) expect(CASE_ROUTES[route][lang][0], `${route} ${lang}`).toMatch(name)
      for (const c of cases) if (`/cases/${c.id}` !== route) expect(JSON.stringify(c), `case ${c.id}`).not.toMatch(name)
    }
    for (const f of ['cases', 'news', 'knowledge_base']) expect(readFileSync(resolve(__dirname, `../src/data/${f}.json`), 'utf-8'), f).not.toContain('Hong Sheng')
  })

  it('a case page is an Article with a three-level breadcrumb; the video case also carries a VideoObject with its upload date', async () => {
    const ld = (route: string, lang: string) => jsonLdFor(route, lang) as any[]
    const art = ld('/cases/5', 'en').find((b) => b['@type'] === 'Article')
    expect(art.url).toBe(`${BASE}/en/cases/5`)
    expect(art.image[0]).toMatch(/^https:\/\/www\.smtengo\.com\/images\/cases\//)
    const crumbs = ld('/cases/5', 'zh').find((b) => b['@type'] === 'BreadcrumbList')
    expect(crumbs.itemListElement.map((i: any) => i.item)).toEqual([`${BASE}/`, `${BASE}/cases`, `${BASE}/cases/5`])
    const vid = ld('/cases/25', 'zh').find((b) => b['@type'] === 'VideoObject')
    expect(vid).toMatchObject({ embedUrl: 'https://www.youtube.com/embed/J6DuQWey5a8', uploadDate: expect.stringMatching(/^2026-11-25T/) })
    expect(ld('/cases/5', 'zh').some((b) => b['@type'] === 'VideoObject')).toBe(false)
    const bms = ld('/solutions/building', 'en').find((b) => b['@type'] === 'VideoObject')
    expect(bms.embedUrl).toBe('https://www.youtube.com/embed/3zhbB5y1XbU')
    expect(bms.thumbnailUrl).toBe('https://i.ytimg.com/vi/3zhbB5y1XbU/hqdefault.jpg')
  })

  it('the /cases shell links every case, and its CollectionPage lists them', async () => {
    const { CASES } = await load()
    for (const lang of ['zh', 'zhCN', 'en']) {
      const html = buildHtml(TEMPLATE, '/cases', lang)
      const prefix = (PREFIXES as any)[lang]
      for (const c of CASES) expect(html).toContain(`href="${prefix}/cases/${c.id}"`)
    }
    const list = (jsonLdFor('/cases', 'zh') as any[]).find((b) => b['@type'] === 'CollectionPage').mainEntity.itemListElement
    expect(list.length).toBe(CASES.length)
  })

  it.each(['/product', '/packages', '/tutorial', '/cases', '/contact'])('%s shell carries real text for crawlers, not a 250-character stub', (route) => {
    for (const lang of ['zh', 'zhCN', 'en']) {
      const html = buildHtml(TEMPLATE, route, lang)
      const main = /<main class="pf"[^>]*>([\s\S]*?)<nav aria-label="(?:網站導覽|网站导览|Site navigation)">/.exec(html)![1]
      expect(bodyText(main).length, `${route} ${lang}`).toBeGreaterThan(lang === 'en' ? 700 : 300)
    }
  })

  it('unfilled case fields ("待定" / "TBD") are left out of the shell', () => {
    const html = buildHtml(TEMPLATE, '/cases/8', 'zh') + buildHtml(TEMPLATE, '/cases/8', 'en')
    expect(html).not.toMatch(/待定|TBD/)
  })
})
