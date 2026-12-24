// Chatbot intent matching — pure functions over knowledge_base.json so the
// KB can be tested without mounting the component (see chatbotMatch.test.ts).

// --- Intent matching helpers ---------------------------------------------
// Synonyms: maps common user phrasings to canonical KB keywords. Keeps the
// KB keyword arrays lean while still catching how real people actually ask.
export const SYNONYMS: Record<string, string[]> = {
  // Pricing
  '多少錢': ['價格', '費用', 'price'],
  '多少': ['價格', 'price'],
  '費用': ['價格', 'pricing'],
  '報價': ['價格', 'quote'],
  'cost': ['price', 'pricing'],
  'how much': ['price', 'cost'],
  'cuanto': ['price', 'precio'],
  // Hours
  '幾點': ['hours', '時間', '營業'],
  '幾點開門': ['營業', 'open', 'hours'],
  '開門時間': ['營業', 'open', 'hours'],
  '什麼時候': ['when', 'hours'],
  'when open': ['hours', 'open'],
  // Location
  '怎麼去': ['address', '地址'],
  '在哪': ['address', '地址', 'location'],
  '怎麼走': ['address', '地址'],
  // LINE
  '加好友': ['line', 'add'],
  '加line': ['line', 'add', '好友'],
  '加入line': ['line'],
  // Shop (KB-001 A.15) — 「商城在哪」 must reach the store entry, not the office address
  '商城在哪': ['智管家商城', '商城網址', '安購商城', '線上購物', '買東西', '網購', '商城', '購物'],
  '商城哪裡': ['智管家商城', '商城網址', '安購商城', '線上購物', '買東西', '網購', '商城', '購物'],
  '哪裡買': ['智管家商城', '商城網址', '安購商城', '線上購物', '買東西', '網購', '商城', '購物'],
  // Product discovery
  '買什麼': ['product', 'packages'],
  '有什麼產品': ['product', 'catalog'],
  '推薦': ['product', 'packages', 'recommend'],
  // Contact
  '找人': ['contact', '客服'],
  '怎麼聯絡': ['contact', '聯絡'],
  'reach you': ['contact'],
  // KB-001 §8 network — how people actually ask about "offline"
  '斷網': ['網路', 'offline'],
  '断网': ['網路', 'offline'],
  '沒網路': ['網路', 'offline'],
  '沒有網路': ['網路', 'offline'],
  '斷線': ['網路', 'offline'],
  'no internet': ['offline', '網路'],
  'no wifi': ['offline', '網路'],
  // KB-001 §4 voice — privacy phrasings
  '語音': ['語音操作'],
  '语音': ['語音操作'],
  'voice': ['語音操作'],
  '偷聽': ['語音', '錄音'],
  '會不會錄音': ['語音', '錄音'],
  '監聽': ['語音', '錄音'],
  // KB-001 §3 door lock
  '密碼鎖': ['門鎖'],
  '指紋鎖': ['門鎖'],
  '電子鎖': ['門鎖'],
  'smart lock': ['door lock'],
  // KB-001 §2 / §1 app
  '下載': ['app', 'download'],
  '下载': ['app', 'download'],
  '哪裡下載': ['app', 'download'],
  // 「App在哪裡下載」 also contains 在哪 (→ address) and answered with the office
  // address (2026-11-08 probe). Only questions that say "app" next to where get the
  // store names, so 「使用手冊在哪裡下載」 is not pulled to app-download.
  'app在哪': ['app store', 'google play'],
  'app 在哪': ['app store', 'google play'],
  'app要去哪': ['app store', 'google play'],
  'app 要去哪': ['app store', 'google play'],
  'app去哪': ['app store', 'google play'],
  'app 去哪': ['app store', 'google play'],
  'app哪裡': ['app store', 'google play'],
  'app 哪裡': ['app store', 'google play'],
  // how-to (KB-001 §9.2.1) — 「公告在哪」 must reach the community module, not the office address
  '公告在哪': ['社區公告', '公布欄怎麼看'],
  '公告哪裡': ['社區公告', '公布欄怎麼看'],
  // KB-001 §8 data — '在哪' alone routes to the address entry, so be specific
  '存在哪': ['資料儲存位置', 'privacy'],
  '國外': ['資料儲存位置', 'privacy'],
  '境外': ['資料儲存位置', 'privacy'],
  // KB-001 §8 account
  '搬家': ['登出', '換住戶'],
  '搬走': ['登出', '換住戶'],
  '退租': ['登出', '換住戶'],
}

// --- Shop detail questions go to the Shop KB first ---------------------------
// The local `shop-platform` entry answers "what is the shop"; its keywords
// (商城, shop, 訂閱…) also catch detail questions whose answer lives only in
// Shop's own KB (lib/shop-knowledge.ts): refunds, stock, card payment, 3D
// verification, 到貨通知, 加盟店 payouts. Those ask Shop first and keep the
// local answer as the fallback when Shop has nothing or is down.
// Never about enGo HMS, so they always prefer the shop:
const SHOP_ONLY_TERMS = [
  '退款', '退貨', '退货', '鑑賞期', '鉴赏期', '到貨通知', '到货通知', '接單生產', '接单生产',
  '繼續付款', '继续付款', '待付款', '刷卡', '3d驗證', '3d验证', '3d 驗證', '銀行驗證', '银行验证',
  '購物車', '购物车', '結帳', '结帐', '结账', '加盟店', '直營店', '直营店', '撥款', '拨款',
  // Sold-out and shipping words only ever mean the shop, yet without the shop named
  // they lost to 營業時間 / 方案 / 社區 entries (2026-11-08 probe: 「運費多少」→ packages,
  // 「賣完了可以通知我嗎」→ community). 缺貨/補貨 stay below: HMS 庫存管理 uses them for
  // 濾芯 and 備品 reminders, and 到貨 alone also means a building parcel.
  '賣完', '卖完', '售完', '運費', '运费',
  // Re-probe after Shop #535 (2026-11-08): 「滿多少免運」 answered with the package
  // prices, 「有LINE Pay嗎」 with the LINE account, 「付款後可以改地址嗎」 with the
  // office address. These words only mean a shop payment or a shop order.
  '免運', '免运', '貨到付款', '货到付款', '街口', '行動支付', '行动支付',
  '改地址', '修改地址', '收件地址', '重複扣款', '重复扣款',
  'line pay', 'linepay',
  'engo shop',
  'refund', 'checkout', 'restock', 'out of stock', 'sold out', 'shipping fee',
]
// Shop topics that can also mean an enGo HMS feature (home inventory, building
// notices), so they prefer the shop only when nothing else local matched or the
// question names the shop:
const SHOP_DETAIL_TERMS = [
  '付款', '信用卡', '訂單', '订单', '下單', '下单', '缺貨', '缺货', '補貨', '补货', '庫存', '库存',
  '發票', '发票', '載具', '團購', '团购', '加盟', '通知',
  // App questions mean the enGo智慧管家 app unless the shop is named; with 商城 they
  // mean the separate enGo Shop app (Shop article shop-app-download: Android live,
  // iPhone coming). Before this, 「商城App在哪裡下載」 answered with the office address.
  'app', '下載', '下载', 'iphone', 'android', 'ios',
  'payment', 'credit card', 'order', 'invoice',
  // Account, service and warranty words exist for enGo too (the enGo app account,
  // enGo after-sales phone and device warranty), so the Shop answers them only
  // when the shop is named: 「商城客服電話」, 「商品保固多久」, 「商城帳號怎麼刪除」.
  '客服', '保固', '刪除', '删除', '註銷', '注销', '手機號碼', '手机号码',
]
// 商品 is store wording (HMS 庫存管理 says 物品), so it names the shop too:
// 「商品缺貨什麼時候補」 answered with office hours before (2026-11-08 probe).
const SHOP_CONTEXT_TERMS = ['商城', 'shop', '安購', '安购', '商品']

// ASCII terms match whole words only ('app' must not fire on 'apple', 'ios' on
// 'studios', 'order' on 'border'); CJK terms have no word breaks, so substring.
const hasTerm = (q: string, t: string): boolean =>
  // eslint-disable-next-line no-control-regex -- an ASCII-only test is the intent
  /^[\x00-\x7f]+$/.test(t)
    ? new RegExp(`(^|[^a-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(q)
    : q.includes(t)

/** True when a (normalized) question should be answered from Shop's KB before the local one. */
export const prefersShopKnowledge = (query: string, bestLocalId: string | null): boolean => {
  const q = query.toLowerCase()
  if (SHOP_ONLY_TERMS.some((t) => hasTerm(q, t))) return true
  if (!SHOP_DETAIL_TERMS.some((t) => hasTerm(q, t))) return false
  return bestLocalId === null || bestLocalId === 'shop-platform' || SHOP_CONTEXT_TERMS.some((t) => hasTerm(q, t))
}

// Normalize a query: lowercase, strip punctuation, collapse whitespace,
// convert full-width digits to half-width.
export const normalizeQuery = (q: string): string => {
  return q
    .toLowerCase()
    .replace(/[？?！!，,。、；;：:()[\]【】「」『』"'`~]/g, ' ')
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
    .replace(/\s+/g, ' ')
    .trim()
}

// Expand a query with synonyms: appends canonical terms so downstream matching
// can find KB entries keyed on the canonical form.
export const expandQuery = (q: string): string => {
  let expanded = q
  for (const [phrase, canon] of Object.entries(SYNONYMS)) {
    if (q.includes(phrase.toLowerCase())) {
      expanded += ' ' + canon.join(' ')
    }
  }
  return expanded
}

// Score an item against a (normalized+expanded) query. Longer keywords score
// higher — they're more specific. Also score weak reverse match (keyword
// contains a short query) at lower weight.
export const scoreItem = (query: string, keywords: string[]): number => {
  let score = 0
  for (const k of keywords) {
    const kw = k.toLowerCase()
    if (!kw) continue
    if (query.includes(kw)) {
      // Longer keyword = more specific hit. Clamp so single-char words still
      // score something but can't dominate.
      score += Math.max(2, Math.min(kw.length, 12))
    } else if (kw.length >= 4 && query.length >= 2 && kw.includes(query)) {
      // Reverse partial match for short user queries like "line"
      score += 1
    }
  }
  return score
}

export const KB_CATEGORIES = ['general', 'catalog', 'products', 'packages', 'tutorials', 'cases', 'youtube', 'faqs', 'howto'] as const

export interface Scored { item: any; cat: string; score: number }

// Score every item across every category and return them best-first.
export const rankKnowledge = (kb: Record<string, any[] | undefined>, query: string): Scored[] => {
  const scored: Scored[] = []
  for (const cat of KB_CATEGORIES) {
    const items = kb[cat]
    if (!items) continue
    for (const item of items) {
      const score = scoreItem(query, item.keywords || [])
      if (score > 0) scored.push({ item, cat, score })
    }
  }
  scored.sort((a, b) => b.score - a.score)
  return scored
}

// ─── Prospect Q&A (src/data/solutions.json qa) ────────────────────────────────
// The 17 prospect questions carry fact-checked answers. A visitor question that is
// close to one of them, in any of the six languages, is answered from it instead of
// from keyword ranking, which sends several of them astray (連鎖 -> 門鎖).

export interface QaItem {
  id: string
  area: string
  q: Record<string, string>
  a: Record<string, string>
}

// Question words every prospect question shares; they say nothing about the topic.
const QA_STOP = new Set(['the', 'a', 'an', 'to', 'of', 'our', 'we', 'us', 'can', 'it', 'do', 'does', 'is', 'are', 'and', 'or', 'for', 'with', 'in', 'on', 'be', 'what', 'how', 'you', 'your', 'need', 'have', 'has', 'into', 'its', 'any', 'there', 'this', 'that', 'le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'et', 'est', 'el', 'los', 'las', 'y', 'es', 'en', 'que', 'se', 'nos', 'nous', 'vous'])
const QA_STOP_CJK = new Set(['可以', '什麼', '什么', '嗎', '吗', '我們', '我们', '需要', '能夠', '一般', '一下'])

/** Character pairs for CJK / kana runs, whole words for Latin runs; question filler removed. */
export const qaGrams = (s: string): Set<string> => {
  // Particles (的 嗎 呢 了 …) end a run, so 「現有的系統」 does not make 「有的」「的系」 look shared.
  const text = normalizeQuery(String(s || '')).replace(/[、。？！，,.!?;；:：'"’“”（）()\-–—/的嗎吗呢了吧啊]/g, ' ')
  const grams = new Set<string>()
  for (const m of text.matchAll(/[぀-ヿ㐀-鿿豈-﫿]+|[a-z0-9à-ÿ]+/g)) {
    const run = m[0]
    if (/^[a-z0-9à-ÿ]+$/.test(run)) {
      if (run.length > 1 && !QA_STOP.has(run)) grams.add(run)
      continue
    }
    if (run.length === 1) { grams.add(run); continue }
    for (let i = 0; i < run.length - 1; i++) {
      const g = run.slice(i, i + 2)
      if (!QA_STOP_CJK.has(g)) grams.add(g)
    }
  }
  return grams
}

const dice = (a: Set<string>, b: Set<string>): number => {
  if (!a.size || !b.size) return 0
  let both = 0
  for (const g of a) if (b.has(g)) both++
  return (2 * both) / (a.size + b.size)
}

/** Similarity at which a prospect question answers outright. */
export const QA_MIN_SCORE = 0.5
/** A looser match still answers when keyword ranking has nothing better than a passing hit. */
export const QA_WEAK_SCORE = 0.35
export const KB_WEAK_SCORE = 6

/** Closest prospect question across all of its languages, or null when none is close enough. */
export const matchQa = (raw: string, items: QaItem[], min = QA_MIN_SCORE): { item: QaItem; score: number } | null => {
  const g = qaGrams(raw)
  let best: { item: QaItem; score: number } | null = null
  for (const item of items || []) {
    for (const text of Object.values(item.q || {})) {
      const score = dice(g, qaGrams(text))
      if (!best || score > best.score) best = { item, score }
    }
  }
  return best && best.score >= min ? best : null
}

export type Resolution =
  | { kind: 'qa'; item: QaItem; score: number; ranked: Scored[] }
  | { kind: 'kb'; ranked: Scored[] }
  | { kind: 'none'; ranked: Scored[] }

/**
 * One routing decision shared by the website chatbot and the LINE bot: a close prospect
 * question answers outright; a looser one answers only when keyword ranking is weak;
 * otherwise the best knowledge-base entry answers.
 */
export const resolveQuestion = (kb: Record<string, any[] | undefined>, qaItems: QaItem[], raw: string): Resolution => {
  const query = expandQuery(normalizeQuery(raw || ''))
  const ranked = query ? rankKnowledge(kb, query) : []
  const qa = matchQa(raw, qaItems, QA_WEAK_SCORE)
  const kbTop = ranked[0]?.score ?? 0
  if (qa && (qa.score >= QA_MIN_SCORE || kbTop < KB_WEAK_SCORE)) return { kind: 'qa', item: qa.item, score: qa.score, ranked }
  return ranked.length ? { kind: 'kb', ranked } : { kind: 'none', ranked }
}
