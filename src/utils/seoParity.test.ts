import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rawMessageIn } from './rawMessage'
import { zhLocale } from '../locale/zh'
import { zhCNLocale } from '../locale/zhCN'
import { enLocale } from '../locale/en'
// @ts-expect-error -- plain .mjs build script, no type declarations
import { ROUTES } from '../../scripts/prerender-meta.mjs'
import solutionsData from '../data/solutions.json'
import { pickField } from '../composables/useLocaleText'

// The prerendered shell sets <title>/description for crawlers, then seo.ts
// overwrites both from seo.* after hydration. When they differ, Google may index
// either (found 2026-11-05: /product shell vs runtime title). The shell strings
// are the source of truth; the locale files must match them exactly.
const LOCALES: Record<string, any> = { zh: zhLocale, zhCN: zhCNLocale, en: enLocale }
const SEO_KEYS: Record<string, string> = { '/': 'home', '/guides/choosing-community-system': 'guideCommunitySystem', '/guides/fresh-air-and-dehumidifying': 'guideFreshAir', '/guides/smart-home-renovation': 'guideRenovation' }
const seoKey = (route: string) => SEO_KEYS[route] ?? route.slice(1)

describe('prerendered shells and runtime seo.* agree', () => {
  // Solution pages are titled from src/data/solutions.json, not seo.* (checked below).
  const pairs = Object.entries(ROUTES as Record<string, Record<string, [string, string]>>)
    .filter(([route]) => !route.startsWith('/solutions/'))
    .flatMap(([route, langs]) => Object.entries(langs).map(([lang, [title, desc]]) => ({ route, lang, title, desc })))

  it('covers every route in all three shell locales', () => {
    expect(pairs.length).toBe(Object.keys(ROUTES).filter((r) => !r.startsWith('/solutions/')).length * 3)
    for (const { lang } of pairs) expect(Object.keys(LOCALES)).toContain(lang)
  })

  it.each(pairs)('$lang $route title', ({ route, lang, title }) => {
    expect(rawMessageIn(LOCALES[lang], `seo.${seoKey(route)}.title`)).toBe(title)
  })

  it.each(pairs)('$lang $route description', ({ route, lang, desc }) => {
    expect(rawMessageIn(LOCALES[lang], `seo.${seoKey(route)}.description`)).toBe(desc)
  })
})

describe('solution shells match the runtime title (facelift 2026-11-24)', () => {
  it('every solution shell uses its seoTitle, names enGo, and says pilot where the page status is pilot', () => {
    const solutions = solutionsData.solutions as any[]
    const titles: string[] = []
    for (const s of solutions) for (const lang of ['zh', 'zhCN', 'en']) {
      const [title] = (ROUTES as any)[`/solutions/${s.id}`][lang]
      expect(title).toBe(pickField(lang, s.seoTitle))
      expect(title).toContain(`enGo ${s.product ? s.product.replace('enGo ', '') : ''}`.trim())
      if (['building', 'care'].includes(s.id)) expect(title).toMatch(/接受試點|接受试点|pilot/)
      titles.push(title)
    }
    expect(new Set(titles).size).toBe(titles.length)
    expect(readFileSync(resolve(__dirname, 'seo.ts'), 'utf-8')).toContain('pickField(locale, sol.seoTitle)')
  })
})

describe('titles and descriptions are long enough to carry brand + keyword + benefit (audit 2026-12-06)', () => {
  const entries = Object.entries(ROUTES as Record<string, Record<string, [string, string]>>)
  const len = (s: string) => [...s].length
  it('every zh / zhCN title is at least 16 characters and every English title at least 24', () => {
    for (const [route, langs] of entries) for (const [lang, [title]] of Object.entries(langs)) {
      expect(len(title), `${lang} ${route}: ${title}`).toBeGreaterThanOrEqual(lang === 'en' ? 24 : 16)
    }
  })
  it('descriptions: zh / zhCN 60-90 characters (home excepted), English 100-210', () => {
    for (const [route, langs] of entries) {
      if (route.startsWith('/solutions/')) continue
      for (const [lang, [, desc]] of Object.entries(langs)) {
        if (lang === 'en') expect(len(desc), `${lang} ${route}`).toBeGreaterThanOrEqual(100)
        if (lang === 'en') expect(len(desc), `${lang} ${route}`).toBeLessThanOrEqual(210)
        else if (route !== '/') expect(len(desc), `${lang} ${route}: ${desc}`).toBeGreaterThanOrEqual(60)
        if (lang !== 'en' && route !== '/') expect(len(desc), `${lang} ${route}`).toBeLessThanOrEqual(90)
      }
    }
  })
  it('no two shells share a title or a description, in any locale', () => {
    for (const idx of [0, 1]) {
      const seen = new Map<string, string>()
      for (const [route, langs] of entries) for (const [lang, v] of Object.entries(langs)) {
        const key = v[idx]
        expect(seen.has(key), `${lang} ${route} duplicates ${seen.get(key)}: ${key}`).toBe(false)
        seen.set(key, `${lang} ${route}`)
      }
    }
  })
  it('the English home title agrees with the English home H1 (not the retired "AI for Sunlight, Air, Water & Food")', () => {
    const [title] = (ROUTES as any)['/'].en
    expect(title).not.toMatch(/Sunlight/)
    expect(title).toContain('Easier days')
  })
})
