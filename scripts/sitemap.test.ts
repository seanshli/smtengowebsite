import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildSitemap, gitLastmod, sourcesFor, SOURCES, lastmodKeys, sourceHash, readManifest } from './sitemap.mjs'
// @ts-expect-error -- plain .mjs build script, ROUTES is not in its .d.mts
import { ROUTES } from './prerender-meta.mjs'

const ROOT = resolve(__dirname, '..')
const entries = (xml: string) => xml.split('<url>').slice(1).map((b) => ({
  loc: /<loc>(.*?)<\/loc>/.exec(b)![1],
  lastmod: /<lastmod>(.*?)<\/lastmod>/.exec(b)![1]
}))

describe('sitemap lastmod comes from the files that feed each route, not a constant', () => {
  it('asks for each route its own source files and writes the date it is given', () => {
    const asked: string[][] = []
    const xml = buildSitemap((files: string[]) => { asked.push(files); return files.includes('src/views/team.vue') ? '2026-03-04' : '2026-05-06' })
    const e = entries(xml)
    expect(e.find((x) => x.loc === 'https://www.smtengo.com/team')!.lastmod).toBe('2026-03-04')
    expect(e.find((x) => x.loc === 'https://www.smtengo.com/en/team')!.lastmod).toBe('2026-03-04')
    expect(e.find((x) => x.loc === 'https://www.smtengo.com/product')!.lastmod).toBe('2026-05-06')
    expect(asked.some((f) => f.includes('src/views/solution.vue'))).toBe(true)
  })

  it('omits <lastmod> when git cannot date a route instead of writing the build date', () => {
    const xml = buildSitemap(() => null)
    expect(xml).not.toContain('<lastmod>')
    expect(xml.split('<url>').length - 1).toBeGreaterThan(50)
  })

  it('every route has source files that exist in the repo (a renamed view cannot silently fall back)', () => {
    for (const route of Object.keys(ROUTES)) {
      const files = sourcesFor(route) as string[]
      expect(files?.length, route).toBeGreaterThan(0)
      for (const f of files) expect(existsSync(resolve(ROOT, f)), `${route}: ${f}`).toBe(true)
    }
    expect(Object.keys(SOURCES).length).toBeGreaterThan(10)
  })

  it('with real git history the dates differ between pages and are real commit dates; no URL is stamped with the old 2026-09-27 constant', () => {
    let shallow = true
    try { shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: ROOT }).toString().trim() !== 'false' } catch { /* no git */ }
    const xml = buildSitemap((files: string[]) => gitLastmod(files))
    const e = entries(xml)
    for (const x of e) expect(x.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    if (shallow) return // fallback (build date) is the documented behaviour on a shallow clone
    expect(new Set(e.map((x) => x.lastmod)).size).toBeGreaterThan(2)
    const git = (f: string) => execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT }).toString().trim()
    expect(e.find((x) => x.loc === 'https://www.smtengo.com/team')!.lastmod).toBe(git('src/views/team.vue'))
  })

  it('falls back to a valid date when git has nothing to say', () => {
    expect(gitLastmod(['no/such/file.vue'], '2026-12-31')).toBe('2026-12-31')
  })

  it('the build dates come from the committed manifest, so a shallow clone (Vercel) still ships <lastmod>', () => {
    const xml = buildSitemap()
    const e = entries(xml)
    expect(e.length).toBe(lastmodKeys().filter((k: string) => !k.endsWith('.html')).length * 3 + 3)
    for (const x of e) expect(x.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('scripts/sitemap-lastmod.json is current: every page is listed and its sources hash matches (run `npm run sitemap:bump` after editing a page)', () => {
    const m = readManifest()
    const stale = lastmodKeys().filter((k: string) => !m[k] || m[k].hash !== sourceHash(k))
    expect(stale, `stale lastmod for ${stale.join(', ')}: run npm run sitemap:bump`).toEqual([])
    expect(Object.keys(m).sort()).toEqual([...lastmodKeys()].sort())
  })

  it('lists every case page in all three languages, with hreflang alternates', () => {
    const xml = buildSitemap()
    for (const id of [5, 24, 25, 26]) {
      for (const pre of ['', '/en', '/zh-cn']) expect(xml).toContain(`<loc>https://www.smtengo.com${pre}/cases/${id}</loc>`)
      expect(xml).toContain(`hreflang="zh-Hans" href="https://www.smtengo.com/zh-cn/cases/${id}"`)
    }
  })

  it('the hand-written public/sitemap.xml is gone (it would be shadowed by the generated one)', () => {
    expect(existsSync(resolve(ROOT, 'public/sitemap.xml'))).toBe(false)
    expect(readFileSync(resolve(ROOT, 'vite.config.ts'), 'utf-8')).toContain('buildSitemap')
  })
})

describe('llms.txt links the English and Simplified Chinese versions of the key pages', () => {
  const txt = readFileSync(resolve(ROOT, 'public/llms.txt'), 'utf-8')
  it.each(['product', 'tutorial', 'packages', 'cases', 'contact', 'legal', 'solutions/home', 'solutions/care', 'solutions/building', 'solutions/shop', 'solutions/integration'])('/en/%s and /zh-cn/%s are linked as markdown links', (p) => {
    expect(txt).toContain(`](https://www.smtengo.com/en/${p})`)
    expect(txt).toContain(`](https://www.smtengo.com/zh-cn/${p})`)
  })
  it('every linked language URL is a real route', () => {
    const real = new Set(Object.keys(ROUTES))
    for (const m of txt.matchAll(/\]\(https:\/\/www\.smtengo\.com\/(?:en|zh-cn)(\/[^)#]*)?\)/g)) expect(real.has(m[1] || '/'), m[0]).toBe(true)
  })
})

describe('llms.txt lists every case page', () => {
  it('has one line per case in src/data/cases.json', () => {
    const txt = readFileSync(resolve(ROOT, 'public/llms.txt'), 'utf-8')
    const cases = JSON.parse(readFileSync(resolve(ROOT, 'src/data/cases.json'), 'utf-8')) as { id: number }[]
    for (const c of cases) expect(txt).toContain(`(https://www.smtengo.com/cases/${c.id})`)
  })
})
