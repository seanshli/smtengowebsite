import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve, join } from 'node:path'

// Sean's content rulings of 2026-11-10. They apply to everything a visitor reads, so the scan covers
// the locale files, the data files, the views/components/layout templates, llms.txt, the prerender
// shells and index.html. Search-synonym lists (the KB `keywords` arrays, chatbotMatch.ts, line-bot.ts),
// the controlled legal documents under public/ and the forbidden-claims lint list are NOT customer copy.
const root = resolve(__dirname, '../..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8')
const walk = (dir: string): string[] =>
  readdirSync(resolve(root, dir)).flatMap((n) => {
    const rel = join(dir, n)
    return statSync(resolve(root, rel)).isDirectory() ? walk(rel) : [rel]
  })

const stripKeywords = (raw: string): string => {
  const data = JSON.parse(raw)
  const drop = (o: any): any =>
    Array.isArray(o) ? o.map(drop) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'keywords').map(([k, v]) => [k, drop(v)])) : o
  return JSON.stringify(drop(data))
}

const COPY: Record<string, string> = {}
for (const f of ['zh', 'zhCN', 'en', 'ja', 'fr', 'es']) COPY[`src/locale/${f}.ts`] = read(`src/locale/${f}.ts`)
for (const f of ['cases', 'packages', 'howto', 'faqs', 'news', 'knowledge_base', 'tutorials', 'legal', 'solutions'])
  COPY[`src/data/${f}.json`] = stripKeywords(read(`src/data/${f}.json`))
for (const f of [...walk('src/views'), ...walk('src/components'), ...walk('src/layout')].filter((p) => p.endsWith('.vue'))) COPY[f] = read(f)
for (const f of ['public/llms.txt', 'scripts/prerender-meta.mjs', 'index.html']) COPY[f] = read(f)

describe('content rulings 2026-11-10', () => {
  it('no Shop subscription plans are offered: no plan tiers, plan headings or plan links (Shop: 尚未開放, 2026-12-11)', () => {
    const banned = /銀卡|银卡|白金卡|訂閱方案|订阅方案|Subscription plans|Silver, Gold and Platinum|Formules d\\'abonnement|Planes de suscripción|サブスクプラン|SHOP_URL \+ 'subscriptions'/
    for (const [f, text] of Object.entries(COPY)) expect(banned.test(text), f).toBe(false)
    // The Shop tagline no longer leads with subscriptions. The controlled legal text (legal.json) keeps its wording until its next revision.
    const tagline = /社區訂閱|社区订阅|[Cc]ommunity subscriptions?|コミュニティ向けサブスク|[Aa]bonnements de résidence|[Ss]uscripciones comunitarias/
    for (const [f, text] of Object.entries(COPY)) if (f !== 'src/data/legal.json') expect(tagline.test(text), f).toBe(false)
  })

  it('安購 / 安购 appears only inside the store full name 「enGo 安購商城」 / 「enGo 安购商城」', () => {
    for (const [f, text] of Object.entries(COPY)) {
      // Sole exception: the Simplified Chinese homepage slogan 「安购理家！什么都不要怕！」 (Sean 2026-11-11).
      const rest = text.replace(/enGo 安購商城/g, '').replace(/enGo 安购商城/g, '').replace(/安购理家！什么都不要怕！/g, '')
      expect(rest, f).not.toMatch(/安購|安购/)
    }
  })
  it('the zhCN slogan is the Mandarin line, not the Hokkien one (Sean 2026-11-11)', () => {
    expect(read('src/locale/zhCN.ts')).toContain("intextLogo: '安购理家！什么都不要怕！'")
    expect(read('src/locale/zhCN.ts')).not.toMatch(/虾咪|攏嘸/)
  })
  it('news credits partnerships to enGo, not 智管家 (Sean 2026-11-11)', () => {
    expect(stripKeywords(read('src/data/news.json'))).not.toMatch(/智管家(?!科技)/)
  })
  it('legal documents use the enGo brand, keeping only the legal entity names (LG-001..003 A.3)', () => {
    for (const f of ['terms', 'privacy', 'return-policy']) {
      const zh = read(`public/${f}.html`)
      const en = read(`public/${f}-en.html`)
      expect(zh, f).not.toMatch(/ENGO 智管家|enGo ?智管家|智管家 ?APP|智管家用戶/)
      expect(zh.replace(/智管家科技股份有限公司/g, ''), f).not.toMatch(/智管家/)
      expect(en, f).not.toMatch(/enGo Smart Home|enGo智管家/)
      expect(zh + en, f).not.toMatch(/安購幣|enGo Coin/) // Shop UI names the points 「engo 幣」
    }
  })
  it('English pages call the brand enGo, not enGo Smart Home', () => {
    expect(read('src/locale/en.ts')).not.toMatch(/enGo Smart Home/)
    expect(read('scripts/prerender-meta.mjs')).not.toMatch(/enGo Smart Home/)
  })
  it('the old store name 智管家商城 is gone from customer copy', () => {
    for (const [f, text] of Object.entries(COPY)) expect(text, f).not.toMatch(/智管家商城/)
  })
  it('no surface quotes the top package price (99,999)', () => {
    for (const [f, text] of Object.entries(COPY)) expect(text, f).not.toMatch(/99,?999/)
    const pkg = JSON.parse(read('src/data/packages.json')).main_packages.find((p: any) => p.id === 'luxury')
    expect(pkg.price).toEqual({ zh: '洽詢', zhCN: '洽询', en: 'Contact us', ja: 'お問い合わせ', fr: 'Sur demande', es: 'Consultar' })
  })
  it('case records carry no contract/budget amounts and no HomeKit/Siri integration claims', () => {
    const text = COPY['src/data/cases.json']
    expect(text).not.toMatch(/預算|预算|完工金額|完工金额|予算|\bBudget\b|Actual completion|Final cost/i)
    expect(text).not.toMatch(/Hey Siri/i)
    expect(text).not.toMatch(/Homekit ?(整合|居家整合|統合|integration|intégration)|HomeKit ?(整合|居家整合|統合|Integration|Intégration)/i)
    expect(text).not.toMatch(/Siri ?(語音聲控|Voice Control Integration)|整合 Siri/)
  })
  it('the team bio says 24 patents everywhere', () => {
    const team = read('src/views/team.vue')
    expect(team).not.toMatch(/二十七項|二十七项|27-patent|27 patents/)
    expect(team).toMatch(/二十四項專利/)
    expect(team).toMatch(/24-patent/)
  })
  it('store short/long names follow the ruling in every locale', () => {
    expect(COPY['src/locale/zh.ts']).toContain("mallTitle: 'enGo 商城'")
    expect(COPY['src/locale/zhCN.ts']).toContain("mallTitle: 'enGo 商城'")
    for (const l of ['en', 'ja', 'fr', 'es']) expect(COPY[`src/locale/${l}.ts`], l).toContain("mallTitle: 'enGo Shop'")
  })
  it('partner 麗寶生醫 uses its current name (Sean 2026-11-11; official site libobio.com: LIHPAO LIFE SCIENCE CORP.)', () => {
    for (const [f, text] of Object.entries(COPY)) expect(text, f).not.toMatch(/麗寶生技|丽宝生技|Lihpao Biotech|Libo Biotech/)
    const all = Object.values(COPY).join('\n')
    expect(all).toContain('麗寶生醫')
    expect(all).toContain('Lihpao Life Science')
    expect(all).toContain('智能富氧艙優化合作')
  })
  it('case records carry no vendor name and no door-lock product or requirement', () => {
    const text = COPY['src/data/cases.json']
    expect(text).not.toMatch(/Aqara/i)
    // No vendor names and no retired enGo air purifier (EAP-01) in case hardware lists.
    expect(text).not.toMatch(/Daikin|大金|ダイキン/i)
    expect(text).not.toMatch(/空氣清淨|空气清净|Air Purifier|Purificateur d'air|Purificador de aire|空気清浄機/i)
    expect(text).not.toMatch(/門鎖|门锁|smart locks?|door ?locks?|serrure|cerradura|スマートロック|ドアロック/i)
  })
})

describe('benchmark review fixes (2026-11-13)', () => {
  const tutorials = JSON.parse(read('src/data/tutorials.json'))
  it('the tutorial voice step says wall tablet only, in every language', () => {
    const voice = tutorials.find((c: any) => c.id === 'individual').steps.find((s: any) => /語音/.test(s.title.zh))
    expect(voice.title.zh).toContain('牆掛平板')
    for (const l of ['zh', 'zhCN', 'en', 'ja', 'fr', 'es']) expect(voice.content[l], l).toMatch(/牆掛平板|墙挂平板|wall tablet|tablette murale|壁掛けタブレット|tableta de pared/)
  })
  it('no unverified "enterprise dashboard" claim', () => {
    expect(read('src/data/tutorials.json')).not.toMatch(/企業儀表板|企业仪表板|enterprise dashboard|tableau de bord d'entreprise|エンタープライズダッシュボード|panel empresarial/i)
  })
  it('no placeholder customer reviews in any locale', () => {
    for (const f of ['zh', 'zhCN', 'en', 'ja', 'fr', 'es']) expect(read(`src/locale/${f}.ts`), f).not.toMatch(/王小明|Li Hua|reviews: \{/)
  })
})
