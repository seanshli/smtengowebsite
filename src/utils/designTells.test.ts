import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Design review 2026-09-22 (taste skill, redesign-preserve). These are the
// template tells we removed; the test keeps them from creeping back.
const views = resolve(__dirname, '../views')
const templateOf = (file: string) => {
    const src = readFileSync(resolve(views, file), 'utf-8')
    const m = /<template>([\s\S]*?)<\/template>\s*<script/.exec(src)
    return m ? m[1] : ''
}
const pages = readdirSync(views).filter((f) => f.endsWith('.vue'))

describe('palette B holds (design review 2026-09-22, D2): no warm-cream or gold hex anywhere in src', () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory() ? walk(resolve(dir, d.name)) : /\.(vue|scss|ts)$/.test(d.name) && !d.name.endsWith('.test.ts') ? [resolve(dir, d.name)] : [])
    const files = walk(resolve(__dirname, '..'))
    // hex form, and the rgb triplets Sass would compile to the same colours (rgba(199,183,99,.x) → #c7b763xx)
    const banned = /#(fefbf6|fdf5ec|f9f3eb|fff7ee|efe7de|e3d9cf|ece3d9|c7b763|faf8f5)\b|rgba?\(\s*(199,\s*183,\s*99|254,\s*251,\s*246|253,\s*245,\s*236|249,\s*243,\s*235)/i
    it('retired warm hexes are gone', () => {
        for (const f of files) expect(readFileSync(f, 'utf-8'), f).not.toMatch(banned)
    })
})

describe('no green (Sean 2026-12-21: the green-and-cream look reads as 米多力, not enGo)', () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory() ? walk(resolve(dir, d.name)) : /\.(vue|scss|ts)$/.test(d.name) && !d.name.endsWith('.test.ts') ? [resolve(dir, d.name)] : [])
    const files = walk(resolve(__dirname, '..'))
    // grille-green, its card step, tile-mint and the green-tinted ink/muted, plus their rgb triplets
    const banned = /#(2f4a3e|26402f|7fb7a4|1e2a25|4a5650)\b|rgba?\(\s*(47,\s*74,\s*62|38,\s*64,\s*47|127,\s*183,\s*164|30,\s*42,\s*37)\b/i
    it('retired green hexes are gone', () => {
        for (const f of files) expect(readFileSync(f, 'utf-8'), f).not.toMatch(banned)
    })
})

describe('AI-SEO entry points exist', () => {
    const pub = resolve(__dirname, '../../public')
    it('llms.txt points AI agents at the knowledge base and the store links', () => {
        const t = readFileSync(resolve(pub, 'llms.txt'), 'utf-8')
        expect(t).toContain('https://www.smtengo.com/knowledge-base.md')
        expect(t).toContain('id6680188565')
        expect(t).toContain('tw.smtengo.engohome.android')
        expect(t).not.toMatch(/Tuya|塗鴉|Alexa/)
    })
    it('the shell head carries icons, manifest, theme-color and explicit robots directives (Meta / Google readiness 2026-09-28)', () => {
        const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8')
        expect(html).toMatch(/<link rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon\.png"/)
        expect(html).toMatch(/<link rel="manifest" href="\/site\.webmanifest"/)
        expect(html).toMatch(/<meta name="theme-color" content="#152939"/)
        expect(html).toMatch(/<meta name="robots" content="index, follow, max-image-preview:large/)
        expect(html).toMatch(/og:image:width" content="1200"/)
        expect(html).toMatch(/twitter:card" content="summary_large_image"/)
        expect(html).toMatch(/GTM-PBH3CKR5/)
        expect(html).toMatch(/gtag\('consent', 'default'/)
        for (const f of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'favicon-32.png', 'site.webmanifest', 'og-image-1200x630.jpg', 'logo.png']) {
            expect(existsSync(resolve(pub, f)), f).toBe(true)
        }
        const manifest = JSON.parse(readFileSync(resolve(pub, 'site.webmanifest'), 'utf-8'))
        expect(manifest.icons.map((i: any) => i.sizes)).toEqual(['192x192', '512x512'])
    })
    it('robots.txt welcomes AI crawlers and hides admin + api', () => {
        const r = readFileSync(resolve(pub, 'robots.txt'), 'utf-8')
        for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(r).toContain(`User-agent: ${bot}`)
        expect(r).toContain('Disallow: /admin/')
        expect(r).toContain('Sitemap: https://www.smtengo.com/sitemap.xml')
    })
})

describe('router links are absolute (QA 2026-09-22: a relative to="product?…" 404ed from /cases/:id)', () => {
    const files = [...readdirSync(resolve(__dirname, '../layout')).map((f) => resolve(__dirname, '../layout', f)), ...pages.map((f) => resolve(views, f))]
        .filter((f) => f.endsWith('.vue'))
    it('every static router-link "to" starts with / or #', () => {
        for (const f of files) {
            const src = readFileSync(f, 'utf-8')
            for (const m of src.matchAll(/<router-link[^>]*\sto="([^"{][^"]*)"/g)) {
                expect(m[1], `${f}: to="${m[1]}"`).toMatch(/^[/#]/)
            }
        }
    })
})

describe('page templates carry no template tells', () => {
    it('no per-page "brandJournal" eyebrow above the page title', () => {
        for (const f of pages) expect(templateOf(f), f).not.toMatch(/\$t\('brandJournal'\)/)
    })
    it('home has no scroll cue and no em/en dash in visible copy', () => {
        const t = templateOf('index.vue')
        expect(t).not.toMatch(/↓/)
        expect(t).not.toMatch(/[—–]/)
        expect(t).not.toMatch(/ed-news-jump/)
    })
    it('home shows the real product screens and links every primary action to a route', () => {
        const t = templateOf('index.vue')
        expect(t).toContain('/images/screens/01-home-tablet.png')
        expect(t).toContain('/images/screens/10-scenes-tablet.png')
        expect(t).not.toMatch(/07-home-phone|hm-phone/)
        expect(t).toContain('/images/howto/devicedata/01-power.png')   // the bento's data cell shows a real 3.2.2 phone screen
        expect(t).not.toMatch(/03-floorplan/)                            // the floor plan is not in 3.2.2 (開發中)
        expect(t).toContain('to="/contact"')
        expect(t).toContain('<BuildingHero')      // facelift 2026-11-24: the solutions are the primary actions
        expect(t).toContain('<SolutionRooms')
        expect(t).toContain('to="/cases"')
    })
    it('home names the builder developments (Sean 2026-12-25) but never the building of a private home', () => {
        const t = templateOf('index.vue')
        expect(t).toContain('pick(bmsCase.title)')
        expect(t).toMatch(/v-for="c in bmsCases"/)
        expect(t).toMatch(/v-for="c in proofCases"[\s\S]*?caseLabel\(c\)/)
        expect(t.match(/v-for="c in proofCases"[\s\S]*?<\/router-link>/)![0]).not.toMatch(/pick\(c\.title\)/)
    })
    it('no decorative 01/02/03 counters or kicker pills (craft floor, design pass 2026-09-25)', () => {
        for (const f of ['coreValue.vue', 'mission.vue', 'vision.vue', 'enviro.vue', 'product.vue']) {
            const tpl = templateOf(f)
            expect(tpl, f).not.toMatch(/padStart\(2, '0'\)/)
            expect(tpl, f).not.toMatch(/tf-num|-plate-num|-block-num|-pillar-num|-card-num/)
            expect(tpl, f).not.toMatch(/class="(?:ev|cv|msn|vsn)-kicker"/)
        }
        expect(templateOf('product.vue')).not.toMatch(/class="tag[ "]/)
        expect(templateOf('vision.vue')).not.toMatch(/business-model-icon|b2b2c\.svg/)
    })
    it('browser surfaces are themed and consent is a thin bottom bar', () => {
        const surfaces = readFileSync(resolve(process.cwd(), 'src/css/base/_surfaces.scss'), 'utf-8')
        expect(surfaces).toMatch(/::selection/)
        expect(surfaces).toMatch(/caret-color/)
        expect(surfaces).toMatch(/:focus-visible/)
        expect(readFileSync(resolve(process.cwd(), 'src/css/main.scss'), 'utf-8')).toMatch(/base\/surfaces/)
        const cookie = readFileSync(resolve(process.cwd(), 'src/css/components/_cookie.scss'), 'utf-8')
        // Critique F1 (2026-12-20): a strip along the bottom edge, one line of text on desktop,
        // its right end left clear for the chat launcher, never a card over the hero.
        expect(cookie).toMatch(/bottom: 0;/)
        expect(cookie).toMatch(/left: 0;[\s\S]*right: 0;/)
        expect(cookie).toMatch(/white-space: nowrap/)
        expect(cookie).toMatch(/padding: 10px 104px/)
        expect(cookie).not.toMatch(/80vw|width: min\(440px/)
    })
    it('the contact form labels every field (no placeholder-as-label)', () => {
        const tpl = templateOf('contact.vue')
        for (const id of ['cf-name', 'cf-phone', 'cf-email', 'cf-city', 'cf-address', 'cf-message']) {
            expect(tpl, id).toContain(`for="${id}"`)
            expect(tpl, id).toContain(`id="${id}"`)
        }
        // The area and every area question are native radio / checkbox groups inside a fieldset with a legend.
        expect(tpl).toContain('<legend id="cf-interest"')
        expect(tpl).toMatch(/<input type="radio" name="interest"/)
        expect(tpl).toMatch(/<input v-if="q.multi" type="checkbox"/)
        expect(tpl).not.toMatch(/:placeholder="`\$\{\$t\('name'\)/)
    })
    it('every store link goes through utils/shopUrl (Sean 2026-09-27: new storefront shoph5.smtengo.com, front page only)', () => {
        const layout = readdirSync(resolve(__dirname, '../layout')).map((f) => readFileSync(resolve(__dirname, '../layout', f), 'utf-8'))
        for (const src of [...layout, ...pages.map((f) => readFileSync(resolve(views, f), 'utf-8'))]) {
            expect(src).not.toMatch(/(^|[^p])h5\.smtengo\.com|smtengoh5\.com/)   // the old mall; shoph5.smtengo.com is fine
        }
        const mod = readFileSync(resolve(__dirname, 'shopUrl.ts'), 'utf-8')
        expect(mod).toContain("SHOP_URL = 'https://shoph5.smtengo.com/'")
        expect(mod).not.toMatch(/smtengoh5|h5\.smtengo\.com\/pages/)
        expect(templateOf('packages.vue')).not.toMatch(/product-reviews|submitReview/)
    })
    it('enGo 安購商城 is a product line: /product has the #shop section with a real store screenshot, nav and footer link it', () => {
        const tpl = templateOf('product.vue')
        expect(tpl).toContain('id="shop"')
        expect(tpl).toContain('/images/screens/13-shop-home.jpg')
        expect(tpl).toContain(':href="SHOP_URL"')
        // The header's 解決方案 menu and the footer's first column (critique F5, 2026-12-20) both list
        // every solution from src/data/solutions.json (facelift 2026-11-24), enGo Shop included.
        expect(readFileSync(resolve(__dirname, '../layout', 'footer.vue'), 'utf-8')).toContain('v-for="s in sol.solutions"')
        expect(readFileSync(resolve(__dirname, '../layout', 'header.vue'), 'utf-8')).toContain('v-for="s in sol.solutions"')
        expect(JSON.parse(readFileSync(resolve(__dirname, '../data/solutions.json'), 'utf-8')).solutions.map((s: any) => s.id)).toContain('shop')
        expect(existsSync(resolve(process.cwd(), 'public/images/screens/13-shop-home.jpg'))).toBe(true)
    })
    it('home never renders the shared case illustration as proof', () => {
        const src = readFileSync(resolve(views, 'index.vue'), 'utf-8')
        expect(src).toMatch(/case-home\.jpg/)   // the filter that excludes it must exist
        expect(templateOf('index.vue')).not.toMatch(/case-home\.jpg/)
    })
})

describe('no em-dash or en-dash in user-visible copy (polish/no-dashes, 2026-09-25)', () => {
    // Blank out a matched span while preserving every '\n' inside it, so line
    // numbers computed from the cleaned string still line up with the original file.
    const blank = (m: string) => m.replace(/[^\n]/g, ' ')

    const stripComments = (src: string, isVue: boolean) => {
        let s = src
        if (isVue) s = s.replace(/<!--[\s\S]*?-->/g, blank)
        s = s.replace(/\/\*[\s\S]*?\*\//g, blank)
        // strip // line comments, but not the "//" inside "http://" or "https://"
        s = s.replace(/(?<!:)\/\/.*$/gm, blank)
        return s
    }

    const root = resolve(__dirname, '../..')
    const localeDir = resolve(__dirname, '../locale')
    const componentsDir = resolve(__dirname, '../components')
    const dataDir = resolve(__dirname, '../data')
    const pub = resolve(root, 'public')

    // Only the data files in the polish/no-dashes scope; other src/data/*.json
    // files (packages.json, tutorials.json) were never part of the cleanup.
    const dataFiles = ['faqs.json', 'knowledge_base.json', 'howto.json', 'news.json', 'cases.json']

    const targets: string[] = [
        ...readdirSync(localeDir).filter((f) => f.endsWith('.ts')).map((f) => resolve(localeDir, f)),
        ...pages.map((f) => resolve(views, f)),
        ...readdirSync(componentsDir).filter((f) => f.endsWith('.vue')).map((f) => resolve(componentsDir, f)),
        ...dataFiles.map((f) => resolve(dataDir, f)),
        resolve(pub, 'llms.txt'),
        resolve(process.cwd(), 'scripts/prerender-meta.mjs'),
        resolve(process.cwd(), 'scripts/gen-knowledge-md.mjs'),
    ]

    it('every target file is free of U+2014 (—) and U+2013 (–) outside comments', () => {
        const failures: string[] = []
        for (const f of targets) {
            const raw = readFileSync(f, 'utf-8')
            const isVue = f.endsWith('.vue')
            const isJsonOrTxt = f.endsWith('.json') || f.endsWith('.txt')
            // JSON/plain-text files have no comment syntax; stripping "//" there
            // would corrupt URLs inside string values, so only strip for .ts/.vue.
            let cleaned = isJsonOrTxt ? raw : stripComments(raw, isVue)
            if (f.endsWith('product.vue')) {
                // the "not supported" table-cell glyph is allowed to keep its em-dash
                cleaned = cleaned.replace(/>[—–]</g, '> <')
            }
            for (const m of cleaned.matchAll(/[—–]/g)) {
                const line = cleaned.slice(0, m.index).split('\n').length
                failures.push(`${f.replace(root + '/', '')}:${line}`)
            }
        }
        expect(failures, failures.join('\n')).toEqual([])
    })
})

describe('home is alive, not a template (design pass 2026-11-05, "more active, not so AI like")', () => {
    const src = readFileSync(resolve(views, 'index.vue'), 'utf-8')
    const t = templateOf('index.vue')
    it('hero is the building you already live in (facelift 2026-11-24): a real-looking photo, lit windows open solutions, the front desk starts the enquiry', () => {
        const hero = readFileSync(resolve(__dirname, '../components/BuildingHero.vue'), 'utf-8')
        expect(hero).toContain('/images/building/hero-building-dusk-1600.webp')
        expect(hero).toMatch(/:to="`\/solutions\/\$\{s\.id\}`"/)
        expect(hero).toMatch(/router\.push\(\{ path: '\/contact', query: \{ area: area\.value \} \}\)/)
        expect(hero).toContain('lt(hero.sample)')                     // generated photos are labelled 示意
        expect(hero).toMatch(/prefers-reduced-motion: no-preference/) // motion only when the visitor allows it
        for (const f of ['hero-building-dusk-1600', 'room-home-1600', 'room-care-1600', 'room-lobby-1600', 'room-shop-1600'])
            expect(existsSync(resolve(__dirname, `../../public/images/building/${f}.webp.json`)), f + ' provenance').toBe(true)
    })
    it('the day player is a real tablist over the real scenes screen and respects reduced motion', () => {
        expect(t).toMatch(/role="tablist"/)
        expect(t).toMatch(/role="tab"/)
        expect(t).toMatch(/:aria-selected="i === day"/)
        expect(src).toMatch(/dayAuto\.value = !reducedMotion\(\)/)
        expect(src).toMatch(/prefers-reduced-motion: reduce/)
        expect(src).toMatch(/const DAY_RING = \[53\.45, 32\.45, 11\.4, 74\.5\]/)
    })
    it('names the feature as the manual does (UM-001 A.19 §12 庫存管理), not 智慧倉儲', () => {
        expect(src).not.toMatch(/智慧倉儲|智慧仓储/)
        expect(src).toContain("capWarehouse: '庫存管理'")
    })
})

describe('footer carries the real wordmark, alive but quiet (2026-11-05, "too simple, make it more visible")', () => {
    const footer = readFileSync(resolve(__dirname, '../layout/footer.vue'), 'utf-8')
    const mark = readFileSync(resolve(__dirname, '../components/FooterMark.vue'), 'utf-8')
    it('uses the vector logo, not typed text, and links home with a label', () => {
        expect(footer).toContain('<FooterMark')
        expect(footer).not.toMatch(/class="ft-word"/)
        // same geometry as the header logo, so the two can never disagree
        const logo = readFileSync(resolve(__dirname, '../assets/logo.svg'), 'utf-8')
        for (const d of logo.match(/ d="[^"]+"/g) || []) expect(mark).toContain(d)
        expect(mark).toMatch(/<router-link to="\/" class="fm" :aria-label="label"/)
    })
    it('only the eye moves, and nothing moves under reduced motion', () => {
        expect(mark).toMatch(/prefers-reduced-motion: reduce\)'\)\.matches\) return/)
        expect(mark).toContain('IntersectionObserver')
        expect(mark).toMatch(/\.fm-iris \{\s*fill: \$brand-orange;/)
    })
})

describe('case studies name places, not customers (2026-11-05)', () => {
    const cases = JSON.parse(readFileSync(resolve(__dirname, '../data/cases.json'), 'utf-8'))
    it('no surname + honorific or internal status markers in any public field or image path', () => {
        const text = JSON.stringify(cases)
        expect(text).not.toMatch(/[一-鿿](小姐|先生|太太|女士)/)
        expect(text).not.toMatch(/\b(Mr|Ms|Mrs)\. [A-Z]/)
        expect(text).not.toMatch(/無資料|結案|\(Finished\)/)
    })
})

describe('mobile layout stability and contrast (review 2026-11-13 P0-2)', () => {
  const src = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf-8')
  it('the app mounts only after the first route resolves, so the footer never flashes at the top (CLS 1.00)', () => {
    expect(src('src/main.ts')).toMatch(/router\.isReady\(\)\.then\(/)
    expect(src('src/main.ts')).not.toMatch(/^app\.mount\('#app'\)/m)
  })
  it('dimmed day moments keep AA contrast on the dark tile', () => {
    expect(src('src/views/index.vue')).not.toMatch(/\.hm-moment \{[^}]*opacity: \.5;/)
  })
  it('news is the lobby notice board: one pinned notice, the rest as pressed-state buttons, keeps #news', () => {
    const board = src('src/components/NewsBoard.vue')
    expect(src('src/views/index.vue')).toContain('<NewsBoard />')
    expect(board).toContain('id="news"')
    expect(board).toContain(':aria-pressed="it.id === curId"')
    expect(board).toContain('aria-live="polite"')
    expect(board).toContain('lt(sample)')
    // stacked on phones, the open notice must not be followed by its own title (F18)
    expect(board).toContain(".nb-list li:has(.nb-row[aria-pressed='true']) { display: none; }")
  })
  it('prospect Q&A: native details, home links to each solution\'s own questions, ask passes the area to /contact', () => {
    const qa = src('src/components/DeskQa.vue')
    expect(src('src/views/index.vue')).toContain('<DeskQa />')
    expect(src('src/views/solution.vue')).toContain('<DeskQa :area="s.id" />')
    expect(qa).toContain('<details')
    expect(qa).toContain("hash: '#qa'")
    expect(qa).toContain('<section id="qa"')
    expect(qa).toContain('query: { area: props.area }')
  })
  it('the building page shows its developments without implying they run the management platform', () => {
    const b = JSON.parse(src('src/data/solutions.json')).solutions.find((s: any) => s.id === 'building')
    expect(b.cases.ids).toEqual([25, 26])
    expect(b.cases.sample).toBe(true)
    expect(b.cases.note.zh).toContain('住家端')
    expect(b.cases.note.zh).toContain('接受試點')
    expect(src('src/views/index.vue')).not.toContain('社區與每一戶，同一套系統')
  })
  it('water-filter certificates are served from the site, not the 403 storage bucket', () => {
    const product = src('src/views/product.vue')
    expect(product).not.toContain('oss.smtengo.com/engo-bucket-prod')
    for (const f of ['engo-w601-sgs.pdf', 'engo-w601-bsmi.pdf']) {
      expect(product).toContain(`href="/docs/${f}"`)
      expect(readFileSync(resolve(__dirname, '../../public/docs', f)).subarray(0, 5).toString()).toBe('%PDF-')
    }
  })
  it('building-world arrows are drawn SVG, not text glyphs', () => {
    for (const f of ['src/components/BuildingHero.vue', 'src/components/SolutionRooms.vue', 'src/views/solution.vue', 'src/components/DeskQa.vue']) {
      expect(src(f)).not.toMatch(/[→↗]/)
    }
  })
})

describe('/product hero reserves its space (review 2026-11-13 P0-2, CLS 0.143)', () => {
  it('the hero device image carries intrinsic width and height', () => {
    const v = readFileSync(resolve(__dirname, '../..', 'src/views/product.vue'), 'utf-8')
    expect(v).toMatch(/class="pd-hero-device"[^>]*width="1920" height="1236"/)
  })
})

describe('page weight (review 2026-11-23: first paint 5.8 s on slow 4G)', () => {
  const src = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf-8')
  it('loads one variable Noto Sans TC and no Noto Serif TC (render-blocking CSS 311 kB → 35 kB gzipped)', () => {
    const html = src('index.html')
    expect(html).toContain('family=Noto+Sans+TC:wght@300..700&display=swap')
    expect(html).not.toMatch(/Noto\+Serif\+TC/)
  })
  it('the two home screenshots ship WebP with a PNG fallback', () => {
    for (const f of ['src/views/index.vue', 'src/views/ecosystem.vue']) {
      expect(src(f), f).toContain('/images/screens/12-home-iphone-400.webp 400w')
      expect(src(f), f).toContain('/images/screens/01-home-tablet-1000.webp 1000w')
    }
    for (const w of ['12-home-iphone.webp', '12-home-iphone-400.webp', '01-home-tablet.webp', '01-home-tablet-1000.webp'])
      expect(existsSync(resolve(__dirname, '../../public/images/screens', w)), w).toBe(true)
  })
})

describe('asking by area (2026-11-24)', () => {
  const src = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf-8')
  it('the contact form asks each solution area its own questions and folds the answers into one message', () => {
    const c = src('src/views/contact.vue')
    expect(c).toContain('ask.questions[currentSol.value.id]')
    expect(c).toContain('composeMessage()')
    expect(c).toContain("import { isTaiwanPhone } from '@/utils/phone'")
    expect(c).toContain(':disabled="sending"')
    const ask = JSON.parse(src('src/data/solutions.json')).ask
    for (const id of ['home', 'building', 'care', 'shop', 'integration']) expect(ask.questions[id]?.length, id).toBeGreaterThan(0)
  })
  it('the chatbot offers a solution page its own questions first', () => {
    const bot = src('src/components/Chatbot.vue')
    expect(bot).toContain('v-for="q in areaQuestions"')
    expect(bot).toMatch(/\\\/solutions\\\/\(\[a-z\]\+\)/)
  })
})

describe('chatbot answers prospect questions from the Q&A (2026-11-24)', () => {
  it('a tapped or word-for-word prospect question is answered from solutions.json qa, not the keyword matcher', () => {
    const bot = readFileSync(resolve(__dirname, '../components/Chatbot.vue'), 'utf-8')
    expect(bot).toContain('const qaHit = qaAnswerFor(rawQuery)')
    expect(bot).toContain('resolveQuestion(knowledgeBase as any, (solutionsData as any).qa.items, raw)')
    expect(readFileSync(resolve(__dirname, '../../lib/chatbot-answer.ts'), 'utf-8')).toContain('resolveQuestion(kb, qaItems, rawQuery')
  })
})
