// Visible, crawlable body content for the prerendered route shells (scripts/prerender-meta.mjs).
//
// Every string here is read from the SAME source the hydrated page renders from (locale files,
// src/data/*.json, or the page's own inline COPY object), never retyped, so the shell cannot
// say anything the page does not. The shell's <h1> is the page's own <h1>: when Vue mounts
// and replaces the shell there is no visible content swap (design finding 2026-12-06: /solutions/shop,
// /cases, /contact and /en showed one headline for seconds and a different one after hydration).
// src/utils/shellParity.test.ts mounts the real views and compares.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const readText = (rel) => readFileSync(join(ROOT, rel), 'utf-8')
const readJson = (rel) => JSON.parse(readText(rel))
const require = createRequire(import.meta.url)

// ── locale messages (TypeScript files, no imports: transpile, evaluate) ────────
const LOCALE_EXPORT = { zh: 'zhLocale', zhCN: 'zhCNLocale', en: 'enLocale' }
const localeCache = {}
export function localeMessages(L) {
  if (localeCache[L]) return localeCache[L]
  // typescript (a dev dependency already needed by vue-tsc) rather than esbuild: esbuild's
  // transformSync does not run inside vitest's jsdom environment.
  const ts = require('typescript')
  const { outputText: code } = ts.transpileModule(readText(`src/locale/${L}.ts`), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } })
  const mod = { exports: {} }
  runInNewContext(`(function(module, exports){${code}\n})`, {})(mod, mod.exports)
  return (localeCache[L] = mod.exports[LOCALE_EXPORT[L]])
}
const dotted = (o, key) => key.split('.').reduce((n, k) => (n == null ? n : n[k]), o)
/** Same lookup the page does with $t(key): the page's locale, no cross-locale fallback. */
export const tKey = (L, key) => {
  const v = dotted(localeMessages(L), key)
  return typeof v === 'string' ? v : ''
}

// ── a view's inline COPY / tx() strings ─────────────────────────────────────────────────────
const unescapeJs = (s) => s.replace(/\\(['"\\])/g, '$1').replace(/\\n/g, '\n')
/** Evaluate `const <name> ... = { ... }` out of a .vue file (plain data literals only). */
export function readVueConst(file, name) {
  const src = readText(file)
  const start = src.search(new RegExp(`const ${name}\\b[^=\\n]*=\\s*\\{`))
  if (start < 0) throw new Error(`[shell-content] const ${name} not found in ${file}`)
  let i = src.indexOf('{', src.indexOf('=', start))
  const begin = i
  let depth = 0
  let quote = ''
  for (; i < src.length; i++) {
    const c = src[i]
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue }
    if (c === '{') depth++
    if (c === '}' && --depth === 0) break
  }
  return runInNewContext(`(${src.slice(begin, i + 1)})`, {})
}
/** The first tx('zh','zhCN','en', …) call after the page's <h1> (its lede). */
export function ledeTx(file, L) {
  const src = readText(file)
  const after = src.slice(src.indexOf('<h1'))
  const m = /tx\(\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/.exec(after)
  if (!m) return ''
  return unescapeJs(L === 'zhCN' ? m[2] : L === 'en' ? m[3] : m[1])
}

// ── data ───────────────────────────────────────────────────────────────────────────────────
const solutionsData = readJson('src/data/solutions.json')
const SOLS = solutionsData.solutions
// Same fallback chain as pickField() in src/composables/useLocaleText.ts, for the three URL locales.
export const pickL = (o, L) => (!o ? '' : L === 'zhCN' ? (o.zhCN ?? o.zh ?? o.en ?? '') : L === 'en' ? (o.en ?? o.zh ?? '') : (o.zh ?? o.en ?? ''))
const plain = (s) => String(s || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/<[^>]+>/g, '').trim()

const PAGES = {
  '/core': { h1: 'coreValueTitle', lede: 'coreValueSubtitle' },
  '/brand': { h1: 'brand.brandStoryTitle', lede: 'brand.intextLogo' },
  '/mission': { h1: 'missionTitle', lede: 'missionSubtitle' },
  '/team': { h1: 'teamTitle', lede: 'teamSubtitle' },
  '/enviro': { h1: 'enviroTitle', file: 'src/views/enviro.vue' },
  '/vision': { h1: 'visionTitle', lede: 'visionIntextLogo' },
  '/ecosystem': { h1: 'ecosystemTitle', file: 'src/views/ecosystem.vue' },
  '/product': { h1: 'product.tablet_intro.title', lede: 'product.tablet_intro.tagline' },
  '/packages': { h1: 'product.packages.tag', lede: 'product.packages.title' },
  '/tutorial': { h1: 'tutorialTitle', lede: 'tutorialSubtitle' },
  '/cases': { h1: 'casesTitle', lede: 'casesSubtitle' }
}

const qaBlock = (items, L) => ({
  h2: pickL(solutionsData.qa.title, L),
  qa: items.map((q) => ({ q: plain(pickL(q.q, L)), a: plain(pickL(q.a, L)) }))
})

/**
 * { h1, lede, sections: [{ h2, items?: string[], qa?: {q,a}[] }] } for a route and locale.
 * Shape is the same for every page so the shell renderer stays dumb.
 */
export function shellContentFor(route, L) {
  const status = (k) => pickL(solutionsData.statusLabel[k], L)
  if (route === '/') {
    const copy = readVueConst('src/views/index.vue', 'COPY')
    const T = copy[L] ?? copy.en
    const rooms = SOLS.filter((s) => s.image)
    return {
      h1: pickL(solutionsData.hero.title, L),
      lede: pickL(solutionsData.hero.lede, L),
      sections: [
        {
          h2: pickL(solutionsData.hero.roomsTitle, L),
          items: rooms.map((s) => `${pickL(s.title, L)} (${pickL(s.role, L)}, ${s.product}): ${s.points.slice(0, 3).map((p) => pickL(p, L)).join('; ')}`)
        },
        { h2: T.ifTitle, items: [T.ifSub, `${T.ifTablet}: ${T.ifTabletCap}`, `iPhone / iPad: ${T.ifIosCap}`, `${T.ifAndroid}: ${T.ifAndroidCap}`] },
        { h2: T.dayTitle, items: [T.daySub, ...T.dayMoments.map((m) => `${m.time} ${m.name}: ${m.body}`)] },
        { h2: T.capTitle, items: [T.capSub, `${T.capData}: ${T.capDataSub}`, `${T.capScenes}: ${T.capScenesSub}`, `${T.capVoice}: ${T.capVoiceSub}`, `${T.capWarehouse}: ${T.capWarehouseSub}`] },
        { h2: T.bmsTitle, items: [T.bmsSub, ...T.bmsItems] },
        { h2: T.proofTitle, items: [T.showroomTitle] },
        { h2: tKey(L, 'newsTitle') },
        qaBlock(solutionsData.qa.items, L),
        { h2: T.ctaTitle, items: [T.ctaSub] }
      ].filter((s) => s.h2)
    }
  }
  if (route.startsWith('/solutions/')) {
    const s = SOLS.find((x) => `/solutions/${x.id}` === route)
    const page = solutionsData.page
    return {
      h1: pickL(s.title, L),
      lede: pickL(s.lede, L),
      crumb: ['enGo', pickL(page.crumb, L), pickL(s.area, L)],
      meta: [s.product, s.status ? status(s.status) : ''].filter(Boolean).join(' · '),
      sections: [
        {
          h2: pickL(page.pointsTitle, L),
          items: s.points.map((p) => `${pickL(p, L)} (${status(p.status)})`)
        },
        s.products && s.products.length ? { h2: pickL(page.productsTitle, L), items: s.products.map((p) => pickL(p, L)) } : null,
        { h2: pickL(page.askTitle, L), items: [pickL(page.askLede, L)] },
        qaBlock(solutionsData.qa.items.filter((q) => q.area === s.id), L),
        {
          h2: pickL(page.others, L),
          items: SOLS.filter((o) => o.id !== s.id).map((o) => `${pickL(o.area, L)}: ${pickL(o.line, L)}`)
        }
      ].filter(Boolean)
    }
  }
  if (route === '/contact') {
    return { h1: pickL(solutionsData.ask.title, L), lede: pickL(solutionsData.ask.lede, L), sections: [] }
  }
  if (route === '/legal') {
    const T = readVueConst('src/views/legal.vue', 'COPY')[L]
    const legal = readJson('src/data/legal.json')
    return {
      h1: T.title,
      lede: T.lead,
      note: T.updatedNote,
      sections: [
        {
          h2: T.allDocs,
          items: legal.documents.map((d) => `${pickL(d.title, L)} (${d.docNo}, ${T.rev} ${d.revision}): ${pickL(d.summary, L)}`)
        }
      ]
    }
  }
  const p = PAGES[route]
  if (!p) throw new Error(`[shell-content] no content mapping for ${route}`)
  const sections = []
  if (route === '/tutorial') {
    const modules = readJson('src/data/howto.json').modules || []
    sections.push({ h2: modules.length ? (L === 'en' ? 'How-to guides by feature' : L === 'zhCN' ? '操作指南（依功能模块）' : '操作指南（依功能模組）') : '', items: modules.map((m) => pickL(m.title, L)) })
  }
  return { h1: tKey(L, p.h1), lede: p.lede ? tKey(L, p.lede) : ledeTx(p.file, L), sections: sections.filter((s) => s.h2) }
}
