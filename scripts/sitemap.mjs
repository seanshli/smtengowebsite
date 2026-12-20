// sitemap.xml, generated at build time (vite closeBundle -> dist/sitemap.xml).
//
// <lastmod> is the date of the last git commit that touched the files which feed that route (its view, the
// components it mounts, the data files it reads), not a constant: it was 2026-09-27 for most URLs because the
// file was edited by hand. The locale files are NOT inputs: they are shared by every page, so counting them would
// stamp every URL with the date of the most recent string edit anywhere. The three language variants of a page
// share one date for the same reason.
//
// Vercel clones shallowly. In a shallow clone the script first tries to fetch the full history; if that fails it
// OMITS <lastmod> (valid per sitemaps.org) instead of writing the build date, which would be as inaccurate as the old
// constant. A route whose files have no history also gets no <lastmod>.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROUTES, PREFIXES, LANGS } from './prerender-meta.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = 'https://www.smtengo.com'
const HREFLANG = { zh: 'zh-Hant', zhCN: 'zh-Hans', en: 'en' }

// route -> [changefreq, priority of the Traditional Chinese URL]. The /zh-cn and /en variants are 0.1 lower, except
// the legal center (all three 0.8); the three legal HTML files are separate. Same values as the hand-written file.
const FREQ = {
  '/': ['weekly', 1.0], '/product': ['weekly', 0.9], '/packages': ['weekly', 0.9],
  '/cases': ['weekly', 0.8], '/tutorial': ['weekly', 0.8],
  '/brand': ['monthly', 0.7], '/mission': ['monthly', 0.7], '/vision': ['monthly', 0.6], '/ecosystem': ['monthly', 0.8],
  '/contact': ['monthly', 0.8], '/legal': ['monthly', 0.8], '/core': ['monthly', 0.8], '/team': ['monthly', 0.7], '/enviro': ['monthly', 0.8]
}
const SOLUTION_FREQ = ['monthly', 0.9]

const V = (n) => `src/views/${n}.vue`
const C = (n) => `src/components/${n}.vue`
const D = (n) => `src/data/${n}.json`
/** Files whose content is the page: edit one and the page changed. */
export const SOURCES = {
  '/': [V('index'), C('BuildingHero'), C('SolutionRooms'), C('NewsBoard'), C('DeskQa'), C('HomeLivingLines'), D('solutions'), D('news'), D('cases')],
  '/core': [V('coreValue')], '/brand': [V('brandStory')], '/mission': [V('mission')], '/team': [V('team')],
  '/enviro': [V('enviro')], '/vision': [V('vision')], '/ecosystem': [V('ecosystem')],
  '/product': [V('product'), C('ProductCatalog'), C('CatalogMenu')],
  '/packages': [V('packages'), D('packages')],
  '/tutorial': [V('tutorial'), D('howto'), D('faqs'), D('tutorials'), D('manual-index')],
  '/cases': [V('cases'), V('CaseDetail'), D('cases')],
  '/legal': [V('legal'), D('legal')],
  '/contact': [V('contact'), D('solutions')]
}
const SOLUTION_SOURCES = [V('solution'), C('DeskQa'), D('solutions')]
const STATIC_PAGES = ['/return-policy.html', '/privacy.html', '/terms.html']

export const sourcesFor = (route) => (route.startsWith('/solutions/') ? SOLUTION_SOURCES : SOURCES[route])

let shallow
const isShallow = () => {
  if (shallow === undefined) {
    const check = () => execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() !== 'false'
    try {
      shallow = check()
      if (shallow) {
        try { execFileSync('git', ['fetch', '--unshallow', '--quiet', '--filter=blob:none'], { cwd: ROOT, stdio: 'ignore', timeout: 30000 }) } catch {}
        shallow = check()
      }
    } catch { shallow = true }
    if (shallow) console.warn('[sitemap] shallow git clone and history fetch failed: <lastmod> omitted')
  }
  return shallow
}

/** YYYY-MM-DD of the newest commit touching any of the files, or null (omit <lastmod>) when git cannot say. */
export function gitLastmod(files, fallback = null) {
  if (isShallow()) return fallback
  const present = files.filter((f) => existsSync(join(ROOT, f)))
  if (!present.length) return fallback
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...present], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : fallback
  } catch { return fallback }
}

const urlFor = (route, lang) => BASE + PREFIXES[lang] + (route === '/' && PREFIXES[lang] ? '' : route)
const prio = (p, lang, route) => (lang === 'zh' || route === '/legal' || !route ? p : Math.round((p - 0.1) * 10) / 10).toFixed(1)

/** @param lastmodFor (files: string[]) => 'YYYY-MM-DD' | null; injectable for tests. */
export function buildSitemap(lastmodFor = gitLastmod) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', '        xmlns:xhtml="http://www.w3.org/1999/xhtml">']
  const entry = (loc, lastmod, [freq, p], lang, route) => {
    out.push('  <url>', `    <loc>${loc}</loc>`, ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []), `    <changefreq>${freq}</changefreq>`, `    <priority>${prio(p, lang, route)}</priority>`)
    if (route) {
      for (const l of LANGS) out.push(`    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${urlFor(route, l)}"/>`)
      out.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${urlFor(route, 'zh')}"/>`)
    }
    out.push('  </url>')
  }
  const routes = Object.keys(ROUTES)
  const content = routes.filter((r) => !r.startsWith('/solutions/'))
  const solutions = routes.filter((r) => r.startsWith('/solutions/'))
  for (const route of [...content, ...solutions]) {
    const files = sourcesFor(route)
    if (!files) throw new Error(`[sitemap] no source files listed for ${route}`)
    const lastmod = lastmodFor(files)
    const meta = route.startsWith('/solutions/') ? SOLUTION_FREQ : FREQ[route]
    if (!meta) throw new Error(`[sitemap] no changefreq/priority for ${route}`)
    for (const lang of ['zh', 'en', 'zhCN']) entry(urlFor(route, lang), lastmod, meta, lang, route)
    // keep the file order of the previous hand-written sitemap: legal HTML after the content pages, before solutions
    if (route === content[content.length - 1]) {
      for (const f of STATIC_PAGES) entry(`${BASE}${f}`, lastmodFor([`public${f}`]), ['yearly', 0.3], 'zh', null)
    }
  }
  out.push('</urlset>', '')
  return out.join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.stdout.write(buildSitemap())
