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
/** Evaluate `const <name> ... = { ... }` (or `[ ... ]`) out of a .vue file (plain data literals only). */
export function readVueConst(file, name, open = '{', context = {}) {
  const close = open === '[' ? ']' : '}'
  const src = readText(file)
  const start = src.search(new RegExp(`const ${name}\\b[^=\\n]*=\\s*\\${open}`))
  if (start < 0) throw new Error(`[shell-content] const ${name} not found in ${file}`)
  let i = src.indexOf(open, src.indexOf('=', start))
  const begin = i
  let depth = 0
  let quote = ''
  for (; i < src.length; i++) {
    const c = src[i]
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue }
    if (c === open) depth++
    if (c === close && --depth === 0) break
  }
  return runInNewContext(`(${src.slice(begin, i + 1)})`, context)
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
const CASES = readJson('src/data/cases.json')
/** The buyer guides (src/views/guide.vue), one data file each. */
export const GUIDES = ['community-system', 'renovation', 'fresh-air'].map((f) => readJson(`src/data/guide-${f}.json`))
const LANG_PREFIX = { zh: '', zhCN: '/zh-cn', en: '/en' }
/** Placeholder values the case data still carries for fields nobody filled in. */
const UNKNOWN = /^(待定|未定|TBD|À déterminer|À définir|Por definir)$/
// Same fallback chain as pickField() in src/composables/useLocaleText.ts, for the three URL locales.
export const pickL = (o, L) => (!o ? '' : L === 'zhCN' ? (o.zhCN ?? o.zh ?? o.en ?? '') : L === 'en' ? (o.en ?? o.zh ?? '') : (o.zh ?? o.en ?? ''))
const plain = (s) => String(s || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/<[^>]+>/g, '').trim()

/** Locale strings the About pages render with v-html: text only, line breaks as spaces. */
const flat = (s) => plain(String(s || '').replace(/<br\s*\/?>/gi, ' ')).replace(/\s+/g, ' ')
/** The body text of the About pages, in page order, so a reader without JavaScript gets more than the headline. */
function aboutSections(route, L) {
  const k = (key) => flat(tKey(L, key))
  if (route === '/core') {
    return [
      { ps: [k('coreValueDescribe')] },
      ...[1, 2, 3].map((n) => {
        const raw = k('coreValue' + n)
        const at = raw.indexOf(' - ')
        return at > 0 ? { h2: raw.slice(0, at), ps: [raw.slice(at + 3)] } : { ps: [raw] }
      }),
      { ps: [k('coreValueConclusion')] }
    ]
  }
  if (route === '/brand') return [{ ps: [1, 2, 3, 4, 5].map((n) => k('brand.paragraph' + n)) }]
  if (route === '/mission') return [{ ps: [k('fiveValues'), k('fiveValues1'), k('fiveValues2'), k('fiveValues3'), k('missionConclusion')] }]
  if (route === '/vision') {
    return [
      ...['sun', 'air', 'water', 'food', 'safety'].map((id) => ({ h2: k(`vision.${id}.title`), ps: [k(`vision.${id}.copy`)] })),
      { ps: [k('vision.closing')], items: [1, 2, 3, 4, 5, 6, 7].map((n) => k('vision' + n)) }
    ]
  }
  if (route === '/team') return readVueConst('src/views/team.vue', 'MEMBERS', '[').map((m) => ({ h2: pickL(m.name, L), ps: [pickL(m.role, L), pickL(m.story, L)] }))
  if (route === '/enviro') return readVueConst('src/views/enviro.vue', 'PILLARS', '[', { ICONS: {} }).map((p) => ({ h2: pickL(p.title, L), ps: [pickL(p.copy, L)], items: pickL(p.points, L) }))
  if (route === '/ecosystem') {
    const named = (list, body) => list.flatMap((x) => [pickL(x, L), x[L + body]]).filter(Boolean)
    const txt = { zh: ['五條產品線', '合作夥伴'], zhCN: ['五条产品线', '合作伙伴'], en: ['Five product lines', 'Partners'] }[L]
    return [
      { h2: txt[0], items: named(readVueConst('src/views/ecosystem.vue', 'LINES', '['), 'Body') },
      { h2: txt[1], items: named(readVueConst('src/views/ecosystem.vue', 'PARTNERS', '['), 'Role') }
    ]
  }
  return []
}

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

/** contact.vue's inline tx() labels for the side desk, read from the view so the shell cannot drift. */
function readVueCopy(file) {
  const src = readText(file)
  const tx = (zh) => {
    const m = new RegExp(`tx\\('${zh}',\\s*'((?:[^'\\\\]|\\\\.)*)',\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(src)
    if (!m) throw new Error(`[shell-content] tx('${zh}', ...) not found in ${file}`)
    return { zh, zhCN: unescapeJs(m[1]), en: unescapeJs(m[2]) }
  }
  return { call: tx('直接來電'), showrooms: tx('展示間') }
}

/** CaseDetail.vue, top to bottom: title, "location, category", history note, then the detail rows. */
function caseContent(c, L) {
  const d = c.details || {}
  const list = (o) => (o ? pickL(o, L) || [] : [])
  const text = (o) => (o ? plain(pickL(o, L)) : '')
  const info = (d.basic_info || [])
    .map((b) => [pickL(b.label, L), pickL(b.value, L)])
    .filter(([, v]) => v && !UNKNOWN.test(v.trim()))
    .map(([k, v]) => `${k}: ${v}`)
  const others = CASES.filter((o) => o.id !== c.id && o.category && c.category && o.category.en === c.category.en)
  return {
    crumb: ['enGo', tKey(L, 'casesTitle'), pickL(c.title, L)],
    h1: pickL(c.title, L),
    meta: `${pickL(c.location, L)}, ${pickL(c.category, L)}`,
    note: tKey(L, 'casesHistoryNote'),
    sections: [
      text(d.intro) ? { h2: tKey(L, 'caseIntro'), items: [text(d.intro)] } : null,
      info.length ? { h2: tKey(L, 'caseBasicInfo'), items: info } : null,
      list(d.needs).length ? { h2: tKey(L, 'caseNeeds'), items: list(d.needs).map(plain) } : null,
      text(d.solution) ? { h2: tKey(L, 'caseSolution'), items: [text(d.solution)] } : null,
      list(d.hardware).length ? { h2: `${tKey(L, 'caseScope')}: ${tKey(L, 'caseHardware')}`, items: list(d.hardware).map(plain) } : null,
      list(d.software).length ? { h2: `${tKey(L, 'caseScope')}: ${tKey(L, 'caseSoftware')}`, items: list(d.software).map(plain) } : null,
      list(d.features).length ? { h2: tKey(L, 'caseFeatures'), items: list(d.features).map(plain) } : null,
      others.length ? { h2: tKey(L, 'casesTitle'), links: others.map((o) => ({ href: `${LANG_PREFIX[L]}/cases/${o.id}`, text: pickL(o.title, L) })) } : null
    ].filter(Boolean)
  }
}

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
        qaBlock(solutionsData.qa.items.filter((q) => q.area === 'general'), L),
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
        // the "a day with it" walkthrough (solutions depth 2026-12-24): each step as title: body
        s.walk ? { h2: pickL(s.walk.title, L), items: s.walk.steps.map((st) => `${pickL(st.title, L)}: ${pickL(st.body, L)}`) } : null,
        // the page's real projects: named developments, or homes by location and layout
        s.cases ? {
          h2: pickL(s.cases.title, L),
          p: s.cases.note ? pickL(s.cases.note, L) : undefined,
          links: s.cases.ids.map((id) => CASES.find((c) => c.id === id)).map((c) => ({ href: `${LANG_PREFIX[L]}/cases/${c.id}`, text: pickL(c.title, L) }))
        } : null,
        s.guide ? { h2: pickL(s.guide.title, L), ps: [pickL(s.guide.body, L)], links: [{ href: `${LANG_PREFIX[L]}${s.guide.to}`, text: pickL(s.guide.action, L) }] } : null,
        { h2: pickL(page.askTitle, L), items: [pickL(page.askLede, L)] },
        qaBlock(solutionsData.qa.items.filter((q) => q.area === s.id), L),
        {
          h2: pickL(page.others, L),
          items: SOLS.filter((o) => o.id !== s.id).map((o) => `${pickL(o.area, L)}: ${pickL(o.line, L)}`)
        }
      ].filter(Boolean)
    }
  }
  const g = GUIDES.find((x) => `/guides/${x.slug}` === route)
  if (g) {
    // guide.vue, top to bottom: each check with its table and questions, how to start, where enGo stands, the other guides.
    return {
      crumb: ['enGo', pickL(g.crumb, L)],
      h1: pickL(g.title, L),
      lede: pickL(g.lede, L),
      sections: [
        ...g.checks.map((c) => ({
          h2: pickL(c.title, L),
          ps: [pickL(c.body, L)],
          table: c.table && { caption: pickL(c.table.caption, L), head: pickL(c.table.head, L), rows: c.table.rows.map((r) => pickL(r, L)) },
          items: c.ask && pickL(c.ask, L),
          links: (c.law || []).map((l) => ({ href: l.href, text: pickL(l.label, L) }))
        })),
        { h2: pickL(g.start.title, L), items: pickL(g.start.steps, L) },
        { h2: pickL(g.engo.title, L), ps: [pickL(g.engo.body, L)], links: [{ href: `${LANG_PREFIX[L]}${g.engo.to}`, text: pickL(g.engo.more, L) }] },
        { h2: tKey(L, 'moreGuides'), links: GUIDES.filter((x) => x !== g).map((x) => ({ href: `${LANG_PREFIX[L]}/guides/${x.slug}`, text: pickL(x.title, L).replace('\n', '') })) },
        { ps: [pickL(g.note, L), pickL(g.edition, L)] }
      ]
    }
  }
  if (route === '/contact') {
    // contact.vue: the form's topic list (the solution areas, then the other reasons), the phone and the showrooms.
    const ask = solutionsData.ask
    const cx = readVueCopy('src/views/contact.vue')
    const showrooms = CASES.filter((c) => c.category && c.category.en === 'Showroom')
    return {
      h1: pickL(ask.title, L),
      lede: pickL(ask.lede, L),
      sections: [
        { h2: pickL(ask.areaLabel, L), items: [...SOLS.map((o) => `${pickL(o.area, L)}${o.product ? ' · ' + o.product : ''}: ${pickL(o.line, L)}`), ...ask.other.map((o) => pickL(o.label, L))] },
        { h2: cx.call[L], items: [`${tKey(L, 'footer.phone')} (${tKey(L, 'footer.time')})`] },
        { h2: 'LINE', items: [tKey(L, 'contactOnLine')] },
        showrooms.length ? { h2: cx.showrooms[L], links: showrooms.map((c) => ({ href: `${LANG_PREFIX[L]}/cases/${c.id}`, text: `${pickL(c.title, L)} (${pickL(c.location, L)})` })) } : null
      ].filter(Boolean)
    }
  }
  const kase = CASES.find((c) => `/cases/${c.id}` === route)
  if (kase) return caseContent(kase, L)
  if (route === '/cases') {
    // cases.vue lists every case as a card linking to its page; grouped here by category, in data order.
    const groups = []
    for (const c of CASES) {
      const cat = pickL(c.category, L)
      let g = groups.find((x) => x.h2 === cat)
      if (!g) groups.push((g = { h2: cat, links: [] }))
      g.links.push({ href: `${LANG_PREFIX[L]}/cases/${c.id}`, text: `${pickL(c.title, L)} (${pickL(c.location, L)})` })
    }
    return { h1: tKey(L, 'casesTitle'), lede: tKey(L, 'casesSubtitle'), note: tKey(L, 'casesHistoryNote'), sections: groups }
  }
  if (route === '/packages') {
    const pk = readJson('src/data/packages.json')
    const price = (p) => (typeof p.price === 'string' ? p.price : pickL(p.price, L))
    const list = (o) => (pickL(o, L) || []).join(L === 'en' ? '; ' : '、')
    return {
      h1: tKey(L, 'product.packages.tag'),
      lede: tKey(L, 'product.packages.title'),
      sections: [
        ...pk.main_packages.map((p) => ({
          h2: pickL(p.name, L),
          items: [
            `${pickL(p.suggested_usage, L)}${price(p) ? ' · ' + price(p) : ''}`,
            `${tKey(L, 'product.packages.functions')}: ${list(p.functions)}`,
            `${tKey(L, 'product.packages.scenarios')}: ${list(p.scenarios)}`,
            `${tKey(L, 'product.packages.components')}: ${list(p.components)}`
          ]
        })),
        { h2: tKey(L, 'product.packages.addOns'), items: pk.add_on_packages.map((p) => `${pickL(p.name, L)}: ${list(p.components)}`) }
      ]
    }
  }
  if (route === '/product') {
    const k = (key) => tKey(L, `product.${key}`)
    const feat = (f) => [k(`tablet_function.features.${f}.title`), k(`tablet_function.features.${f}.body`)].filter(Boolean).join(': ')
    return {
      h1: k('tablet_intro.title'),
      lede: k('tablet_intro.tagline'),
      sections: [
        { h2: k('brand_intro.heading'), items: [k('brand_intro.lead'), k('brand_intro.scenes')].filter(Boolean) },
        { h2: k('tablet_function.tag'), items: ['voice', 'floorplan', 'inventory'].map(feat).filter(Boolean) },
        { h2: k('filter_list.title'), items: [1, 2, 3].map((n) => [k(`filter_list.list0${n}.title`), k(`filter_list.list0${n}.desc`)].filter(Boolean).join(': ')).filter(Boolean) },
        { h2: k('shop.title'), items: [k('shop.lede'), k('shop.note')].filter(Boolean) }
      ].filter((x) => x.h2 && x.items.length)
    }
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
  const sections = aboutSections(route, L)
  if (route === '/tutorial') {
    const modules = readJson('src/data/howto.json').modules || []
    sections.push({ h2: modules.length ? (L === 'en' ? 'How-to guides by feature' : L === 'zhCN' ? '操作指南（依功能模块）' : '操作指南（依功能模組）') : '', items: modules.map((m) => `${pickL(m.title, L)}: ${plain(pickL(m.summary, L))}`) })
    // The same questions the page lists under its FAQ heading (and the FAQPage markup carries).
    const faqs = readJson('src/data/faqs.json').slice(0, 30)
    sections.push({ h2: tKey(L, 'faqTitle'), qa: faqs.map((f) => ({ q: plain(pickL(f.question, L)), a: plain(pickL(f.answer, L)) })) })
  }
  return { h1: tKey(L, p.h1), lede: p.lede ? tKey(L, p.lede) : ledeTx(p.file, L), sections: sections.filter((s) => s.h2 || s.ps?.some(Boolean)) }
}
