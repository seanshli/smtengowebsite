// Per-route prerender of <head> meta so non-JS crawlers and social scrapers
// (Facebook / LINE / X) get correct title + Open Graph per page.
// Writes dist/<route>/index.html clones of the SPA shell with route-specific
// meta. Vercel serves these static files before the catch-all rewrite.
//
// Invoked two ways (belt + suspenders): as a Vite closeBundle plugin (see
// vite.config.ts, which delegates here so the route table cannot drift) and as
// an npm postbuild CLI.
//
// THREE INDEXED LOCALES. Traditional Chinese is the default and stays unprefixed
// so every existing URL and backlink keeps working; English mirrors under /en and
// Simplified Chinese under /zh-cn (lowercase only). Each shell declares all three
// as hreflang alternates (zh-Hant, zh-Hans, en, plus x-default), which is what makes the
// annotation valid — a hreflang set whose entries all resolve to one URL is
// discarded by Google, which is what this site used to ship.
//
// SOURCE OF TRUTH for page titles and descriptions. The zh strings are mirrored
// in seo.* of src/locale/zh.ts, the zhCN strings in src/locale/zhCN.ts and the en strings in src/locale/en.ts, because
// seo.ts sets document.title from those after hydration; src/utils/seoParity.test.ts
// fails when the two drift. Edit here first, then copy into the locale files.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GUIDES, shellContentFor } from './shell-content.mjs'
import { caseMeta } from '../src/utils/caseMeta.mjs'

const BASE = 'https://www.smtengo.com'
export const DEFAULT_OG_IMAGE = `${BASE}/og-image-1200x630.jpg`
const EN_PREFIX = '/en'
// Keep in step with LOCALE_PREFIXES in src/utils/localePaths.ts (a test compares them).
export const PREFIXES = { zh: '', zhCN: '/zh-cn', en: EN_PREFIX }
export const LANGS = ['zh', 'zhCN', 'en']
const HTML_LANG = { zh: 'zh-Hant', zhCN: 'zh-Hans', en: 'en' }
const OG_LOCALE = { zh: 'zh_TW', zhCN: 'zh_CN', en: 'en_US' }
const urlFor = (route, lang) => BASE + PREFIXES[lang] + (route === '/' && PREFIXES[lang] ? '' : route)

// route -> { zh: [title, desc], zhCN: [title, desc], en: [title, desc] }
export const ROUTES = {
  '/': {
    zh: ['enGo - 住家與社區合一的智慧生活系統', 'enGo 是住家與社區合一的智慧生活系統：牆掛平板、手機 App 與雲端服務，管理家中照明、空調、窗簾與感測器，以及社區公告、報修、公設預約；enGo 安購商城提供社區鄰里市集。'],
    zhCN: ['enGo - 住家与社区合一的智慧生活系统', 'enGo 是住家与社区合一的智慧生活系统：墙挂平板、手机 App 与云端服务，管理家中照明、空调、窗帘与传感器，以及社区公告、报修、公设预约；enGo 安购商城提供社区邻里市集。'],
    en: ['enGo | Easier days, hidden in what you already have', 'enGo is a smart-living system for the home and the community: wall tablet, phone app and cloud service for lights, air conditioning, curtains and sensors, plus community notices, repairs and facility booking.']
  },
  '/core': {
    zh: ['核心價值 | enGo 的設計理念', 'enGo 以 AI 整合陽光、空氣、水與食物，從健康、安心到便利，打造智慧生活的核心價值。看看我們的設計理念，預約展示間親自體驗。'],
    zhCN: ['核心价值 | enGo 的设计理念', 'enGo 以 AI 整合阳光、空气、水与食物，从健康、安心到便利，打造智慧生活的核心价值。看看我们的设计理念，预约展示间亲自体验。'],
    en: ['Core Values | The enGo Design Philosophy', 'enGo brings sunlight, air, water and food together with AI, with health, safety and ease as the core of smart living.']
  },
  '/brand': {
    zh: ['品牌故事 | enGo 的創立初衷與起源', '了解 enGo 的創立初衷與品牌故事：我們如何用科技讓每個家庭享有高品質的智慧生活。看完故事，歡迎預約展示間，親自感受。'],
    zhCN: ['品牌故事 | enGo 的创立初衷与起源', '了解 enGo 的创立初衷与品牌故事：我们如何用科技让每个家庭享有高品质的智慧生活。看完故事，欢迎预约展示间，亲自感受。'],
    en: ['Brand Story | The Origin of enGo', 'How enGo began, and why we build technology that gives every household a genuinely better everyday life.']
  },
  '/mission': {
    zh: ['我們的使命 | enGo 智慧居家的初衷', 'enGo 的使命：運用 AIoT 技術，讓智慧居家成為人人都能負擔的生活必需品。了解我們為何而做，也歡迎與團隊聊聊您的家。'],
    zhCN: ['我们的使命 | enGo 智慧居家的初衷', 'enGo 的使命：运用 AIoT 技术，让智慧居家成为人人都能负担的生活必需品。了解我们为何而做，也欢迎与团队聊聊您的家。'],
    en: ['Our Mission | enGo: The Smart Home as an Affordable Necessity', 'Using AIoT to make the smart home an affordable necessity rather than a luxury. Learn why enGo exists, and talk to our team about your own home.']
  },
  '/team': {
    zh: ['經營團隊 | enGo 創始團隊與董事顧問', '認識 enGo 的創始團隊與董事顧問：跨越 AI、營運、設計與技術戰略的四位掌舵者。了解是誰在打造 enGo，並歡迎與我們聯繫。'],
    zhCN: ['经营团队 | enGo 创始团队与董事顾问', '认识 enGo 的创始团队与董事顾问：跨越 AI、运营、设计与技术战略的四位掌舵者。了解是谁在打造 enGo，并欢迎与我们联系。'],
    en: ['Leadership Team | enGo Founders and Board Advisor', 'Meet the founders and board advisor behind enGo, spanning AI, operations, design and technology strategy.']
  },
  '/enviro': {
    zh: ['智慧環控 | enGo 陽光、空氣、水與廚房', '整合陽光、空氣、水與智慧廚房的全方位環控方案：動態控溫、空氣淨化監測、智慧水務與廚房安全。預約展示間，看整套系統如何連動。'],
    zhCN: ['智慧环控 | enGo 阳光、空气、水与厨房', '整合阳光、空气、水与智慧厨房的全方位环控方案：动态控温、空气净化监测、智慧水务与厨房安全。预约展示间，看整套系统如何联动。'],
    en: ['Environmental Control | enGo for Sunlight, Air, Water & Kitchen', 'One system for sunlight and temperature, air quality, water management and kitchen safety. Book a showroom visit to see how it all works together.']
  },
  '/vision': {
    zh: ['未來願景 | enGo 一站式智慧生活平台', 'enGo 的願景：整合雲端倉儲、聯網設備與生活採購，打造定義未來的一站式智慧生活平台。了解我們的下一步，歡迎與團隊聯繫。'],
    zhCN: ['未来愿景 | enGo 一站式智慧生活平台', 'enGo 的愿景：整合云端仓储、联网设备与生活采购，打造定义未来的一站式智慧生活平台。了解我们的下一步，欢迎与团队联系。'],
    en: ['Our Vision | enGo: One Platform for the Smart Home', 'Cloud storage, connected devices and everyday purchasing on a single platform for the smart home. See where enGo is heading, and get in touch with the team.']
  },
  '/ecosystem': {
    zh: ['智慧生態系 | enGo AIoT 整合平台', '探索 enGo 智慧生態系：牆掛平板、手機 App 與 enGo 商城三個入口，五條產品線與合作夥伴，串連家中每一個智慧裝置。'],
    zhCN: ['智慧生态系 | enGo AIoT 整合平台', '探索 enGo 智慧生态系：墙挂平板、手机 App 与 enGo 商城三个入口，五条产品线与合作伙伴，串连家中每一个智慧设备。'],
    en: ['Smart Ecosystem | The enGo AIoT Platform', 'The wall tablet, the phone app and enGo Shop as three doors into one system, five product lines, and the partners behind them.']
  },
  '/product': {
    zh: ['產品介紹 | enGo AI智慧中控系統、淨水系統與 enGo 商城', '探索 enGo AI智慧中控平板、水維氧智慧淨水系統與智慧環控，以及 enGo 安購商城的社區鄰里市集。預約展示間，親自體驗。'],
    zhCN: ['产品介绍 | enGo AI智慧中控系统、净水系统与 enGo 商城', '探索 enGo AI智慧中控平板、水维氧智慧净水系统与智慧环控，以及 enGo 安购商城的社区邻里市集。预约展示间，亲自体验。'],
    en: ['Products | enGo AI Hub, Water System & enGo Shop', 'The enGo AI control tablet, the Shui Wei Yang smart water system, environmental control, and enGo Shop for a neighbourhood marketplace.']
  },
  '/packages': {
    zh: ['智慧家居套裝方案 | enGo 基礎版、進階版與豪華版', '依居住空間挑選 enGo 智慧家居套裝：基礎版、進階版與豪華版，列出各版本的功能、情境與設備清單。想了解細節，歡迎預約諮詢。'],
    zhCN: ['智慧家居套装方案 | enGo 基础版、高级版与豪华版', '依居住空间挑选 enGo 智慧家居套装：基础版、高级版与豪华版，列出各版本的功能、情境与设备清单。想了解细节，欢迎预约咨询。'],
    en: ['Smart Home Packages | enGo Basic, Advanced & Luxury Editions', 'Choose the smart home package that fits your space: Basic, Advanced and Luxury editions, with the functions, scenes and equipment list of each. Ask us for details.']
  },
  '/tutorial': {
    zh: ['使用教學 | enGo 操作指南與影音教學，開啟智慧生活', '詳細的 enGo 產品使用教學與影音指南，依功能模組說明家電控制、情境與設備數據，幫助您輕鬆上手智慧家庭系統。有疑問可用 LINE 問我們。'],
    zhCN: ['使用教学 | enGo 操作指南与影音教学，开启智慧生活', '详细的 enGo 产品使用教学与影音指南，依功能模块说明家电控制、情境与设备数据，帮助您轻松上手智慧家庭系统。有疑问可用 LINE 问我们。'],
    en: ['Tutorials | Getting Started with enGo', 'Step-by-step guides and videos for setting up and living with your enGo system, organised by feature: device control, scenes, device data and more.']
  },
  '/cases': {
    zh: ['案例分享 | enGo 智慧家居實作紀錄與建案導入', '查看 enGo 在住宅、辦公室及各式建築中的智慧家居實作案例：裝了什麼、怎麼設定，見證生活品質的提升。想看實景，歡迎預約展示間。'],
    zhCN: ['案例分享 | enGo 智慧家居实作记录与建案导入', '查看 enGo 在住宅、办公室及各式建筑中的智慧家居实作案例：装了什么、怎么设置，见证生活品质的提升。想看实景，欢迎预约展示间。'],
    en: ['Case Studies | enGo Installations in Homes and Developments', 'Real homes, offices and developments running enGo: what was installed, how it was set up and what changed. Book a showroom visit to see it in person.']
  },
  '/guides/choosing-community-system': {
    zh: ['社區物業管理系統怎麼選？管委會先問這 7 件事 | enGo', '管委會與物業挑選社區管理系統時，先確認資料歸屬、住戶個資、現有門禁與對講能否整合，以及三年總費用。附可以直接問廠商的問題，可列印帶去開會。'],
    zhCN: ['社区物业管理系统怎么选？管委会先问这 7 件事 | enGo', '管委会与物业挑选社区管理系统时，先确认数据归属、住户个资、现有门禁与对讲能否整合，以及三年总费用。附可以直接问厂商的问题，可打印带去开会。'],
    en: ['Choosing a Community Management System in Taiwan | enGo Guide', 'Seven questions for a management committee before choosing a system: data ownership, residents\' privacy, existing equipment and three-year cost. A printable checklist.']
  },
  '/guides/fresh-air-and-dehumidifying': {
    zh: ['新風機、全熱交換器、新風除濕機差在哪？三種比較表 | enGo', '新風機負責換氣，全熱交換器減少冷氣負擔，新風除濕機再加上除濕。用一張表比較三種設備，並列出裝修前要預留的空間與可以直接問廠商的問題。'],
    zhCN: ['新风机、全热交换器、新风除湿机差在哪？三种比较表 | enGo', '新风机负责换气，全热交换器减少冷气负担，新风除湿机再加上除湿。用一张表比较三种设备，并列出装修前要预留的空间与可以直接问厂商的问题。'],
    en: ['Fresh Air Units, ERVs and Dehumidifiers Compared | enGo Guide', 'What separates a fresh air unit, an energy recovery ventilator and a fresh air dehumidifier in a humid climate, with a comparison table and questions for vendors.']
  },
  '/guides/smart-home-renovation': {
    zh: ['裝修前的智慧家居規劃：水電施工前先決定 6 件事 | enGo', '新成屋或老屋裝修想做智慧家居，先確認中性線、網路線、窗簾電源與通訊協定。附 Matter、Zigbee、Wi-Fi、紅外線比較表，以及給設計師的問題。'],
    zhCN: ['装修前的智慧家居规划：水电施工前先决定 6 件事 | enGo', '新成屋或老屋装修想做智慧家居，先确认中性线、网线、窗帘电源与通信协议。附 Matter、Zigbee、Wi-Fi、红外线比较表，以及给设计师的问题。'],
    en: ['Smart Home Planning Before Renovation: 6 Decisions | enGo Guide', 'Neutral wires, network cables, curtain power and protocols: six decisions to make before electrical work, with a Matter, Zigbee, Wi-Fi and infrared comparison.']
  },
  '/legal': {
    zh: ['法務文件中心 | 服務條款、隱私權政策、退貨與保固政策', '商城買家、住戶、建案與社區、合作夥伴適用的全部法律文件，繁體中文與英文版本。依身分找到適用文件，看完即可在線上留下審閱確認，由專人跟進。'],
    zhCN: ['法务文件中心 | 服务条款、隐私权政策、退货与保固政策', '商城买家、住户、建案与社区、合作伙伴适用的全部法律文件，繁体中文与英文版本。依身份找到适用文件，看完即可在线上留下审阅确认，由专人跟进。'],
    en: ['Legal Center | Terms, Privacy, Returns & Warranty', 'Every legal document for store customers, households, developments and partners, in Traditional Chinese and English, with a review acknowledgement form.']
  },
  '/contact': {
    zh: ['聯絡我們 | 諮詢 enGo 智慧家居解決方案', '想了解 enGo 的住家、社區、照護與店家解決方案？填寫表單或用 LINE 聯繫，專人將依您的情況回覆，並安排展示間體驗與規劃建議。'],
    zhCN: ['联络我们 | 咨询 enGo 智慧家居解决方案', '想了解 enGo 的住家、社区、照护与店家解决方案？填写表单或用 LINE 联系，专人将依您的情况回复，并安排展示间体验与规划建议。'],
    en: ['Contact Us | Talk to enGo about Home, Building, Care or Shop', 'Interested in enGo? Send us a message or reach us on LINE, and a specialist will get back to you and arrange a showroom visit and planning advice.']
  }
}

const HERE = dirname(fileURLToPath(import.meta.url))
const readJson = (rel) => JSON.parse(readFileSync(join(HERE, '..', rel), 'utf-8'))
// Markdown links / bold → plain text for schema.org `text` fields.
const plain = (s) => String(s || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/\s*\n+\s*/g, ' ').trim()
const pickL = (o, L) => (o && (o[L] ?? o.zh ?? o.en)) || ''

// Solution pages (facelift 2026-11-24): one shell per solution and locale, titled exactly as
// src/utils/seo.ts titles them at runtime (seoTitle in solutions.json), described by the lede.
export const SOLUTIONS = readJson('src/data/solutions.json').solutions
export const QA_ITEMS = readJson('src/data/solutions.json').qa.items
const SOLUTIONS_CRUMB = readJson('src/data/solutions.json').page.crumb
// Search titles lead with what a buyer would type, then the product name (search review 2026-12-25).
export const solutionTitle = (s, L) => pickL(s.seoTitle, L)
for (const s of SOLUTIONS) {
  ROUTES[`/solutions/${s.id}`] = Object.fromEntries(LANGS.map((L) => [L, [solutionTitle(s, L), plain(pickL(s.lede, L))]]))
}


// Buyer guides (src/views/guide.vue): each one's text, dates and sources live in one data file.
export const guideFor = (route) => GUIDES.find((g) => `/guides/${g.slug}` === route) || null

const shortTitle = (t) => t.split(/ [|-] /)[0].trim()

// ---- case pages (/cases/:id) ---------------------------------------------------------------------
// One shell per case and locale (2026-12-24). Until then every case URL was served the home shell (home title,
// canonical "/"), so none of the 22 case pages could be indexed. Customer, developer and partner names are kept
// out of src/data/cases.json (Sean, 2026-12-24: publish the cases without names).
// Kept out of ROUTES on purpose: ROUTES is the site navigation printed in every shell and the list the
// locale-parity tests walk; 22 cases x 3 languages belong in neither.
export const CASES = readJson('src/data/cases.json')
const LIST_SEP = { zh: '、', zhCN: '、', en: '; ' }
export const CASE_ROUTES = Object.fromEntries(CASES.map((c) => [
  `/cases/${c.id}`,
  Object.fromEntries(LANGS.map((L) => [L, caseMeta(c, (o) => pickL(o, L), ROUTES['/cases'][L][0], LIST_SEP[L])]))
]))
export const caseFor = (route) => CASES.find((c) => `/cases/${c.id}` === route) || null
/** [title, description] per locale for any prerendered route. */
export const metaFor = (route) => ROUTES[route] || CASE_ROUTES[route]
const caseImage = (c) => (c && c.image ? BASE + encodeURI(c.image) : DEFAULT_OG_IMAGE)

/** schema.org VideoObject for a YouTube video the page embeds; only with a verified upload date. */
function videoObject(v, L, description) {
  if (!v || !v.id || !v.uploadDate) return null
  return {
    '@context': 'https://schema.org', '@type': 'VideoObject',
    name: pickL(v.title, L), description,
    thumbnailUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
    uploadDate: v.uploadDate,
    embedUrl: `https://www.youtube.com/embed/${v.id}`,
    url: `https://www.youtube.com/watch?v=${v.id}`,
    inLanguage: HTML_LANG[L],
    publisher: { '@id': `${BASE}/#organization` }
  }
}

// ---- site-level and page-type structured data -----------------------------------------------------
// Organization and WebSite used to be one static copy in index.html, so /en and /zh-cn shipped the Chinese
// description and no language. They are now built per locale here and the static copy is stripped from every
// shell (buildHtml). Legal name stays the Chinese one; the English name is an alternateName.
const ORG_ADDRESS = {
  zh: { streetAddress: '八德路二段325號3樓', addressLocality: '台北市中山區' },
  zhCN: { streetAddress: '八德路二段325号3楼', addressLocality: '台北市中山区' },
  // Same address as the Chinese one, in the usual English order.
  en: { streetAddress: '3F, No. 325, Sec. 2, Bade Rd.', addressLocality: 'Zhongshan District, Taipei City' }
}
const SAME_AS = [
  'https://www.facebook.com/smtengo',
  'https://www.instagram.com/engo_smtengo',
  'https://www.youtube.com/@enGo%E6%99%BA%E6%85%A7%E7%AE%A1%E5%AE%B6',
  'https://lin.ee/THIUSjW'
]
const HOURS = { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' }
const CONTACT_POINT = { telephone: '+886-2-27510218', contactType: 'customer service', areaServed: 'TW', availableLanguage: ['zh-TW', 'en'] }

const orgBlock = (L) => ({
  '@context': 'https://schema.org', '@type': 'Organization', '@id': `${BASE}/#organization`,
  name: 'enGo',
  legalName: '智管家科技股份有限公司',
  alternateName: ['enGo智管家', 'SmtenGo', 'Smart enGo Home Technology Corp.'],
  url: BASE,
  logo: { '@type': 'ImageObject', url: `${BASE}/logo.png`, width: 200, height: 200 },
  image: DEFAULT_OG_IMAGE,
  description: ROUTES['/'][L][1],
  address: { '@type': 'PostalAddress', ...ORG_ADDRESS[L], addressRegion: 'Taipei', postalCode: '10491', addressCountry: 'TW' },
  contactPoint: { '@type': 'ContactPoint', telephone: CONTACT_POINT.telephone, email: 'service@smtengo.com', contactType: CONTACT_POINT.contactType, areaServed: 'TW', availableLanguage: CONTACT_POINT.availableLanguage },
  sameAs: SAME_AS
})
const websiteBlock = (L) => ({
  '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${BASE}${PREFIXES[L]}/#website`,
  name: 'enGo', url: urlFor('/', L), inLanguage: HTML_LANG[L],
  description: ROUTES['/'][L][1],
  publisher: { '@id': `${BASE}/#organization` }
})

/**
 * BreadcrumbList. Solution pages carry a visible breadcrumb ("enGo / Solutions / <area>", solution.vue); the
 * middle crumb has no page of its own, so it points where the site's own "Solutions" menu item points
 * (header.vue: /solutions/home). Other pages have no visible breadcrumb: two levels, home then the page.
 */
export function breadcrumbFor(route, L) {
  if (route === '/') return null
  const items = [['enGo', urlFor('/', L)]]
  if (route.startsWith('/solutions/')) {
    const s = SOLUTIONS.find((x) => `/solutions/${x.id}` === route)
    items.push([pickL(SOLUTIONS_CRUMB, L), urlFor('/solutions/home', L)], [pickL(s.area, L), urlFor(route, L)])
  } else if (CASE_ROUTES[route]) {
    items.push([shortTitle(ROUTES['/cases'][L][0]), urlFor('/cases', L)], [shortTitle(CASE_ROUTES[route][L][0]), urlFor(route, L)])
  } else {
    items.push([shortTitle(ROUTES[route][L][0]), urlFor(route, L)])
  }
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
  }
}

/**
 * Structured data for crawlers and answer engines (AI-SEO). Lives in the static
 * shells, not the SPA bundle, so it is there before any JavaScript runs.
 * Claims mirror KB-001 / the site copy; nothing new is asserted here.
 */
export function jsonLdFor(route, lang) {
  const L = lang === 'en' || lang === 'zhCN' ? lang : 'zh'
  // Legal name: Chinese on the Chinese shells (same characters in both scripts), the English name on /en.
  const LEGAL_NAME = L === 'en' ? 'Smart enGo Home Technology Corp.' : '智管家科技股份有限公司'
  const prefix = PREFIXES[L]
  const blocks = [orgBlock(L), websiteBlock(L)]
  if (route === '/' || route === '/product') {
    blocks.push({
      '@context': 'https://schema.org', '@type': 'MobileApplication',
      name: 'enGo智慧管家',
      operatingSystem: 'iOS, Android', applicationCategory: 'LifestyleApplication',
      description: L === 'en'
        ? 'Companion app for the enGo home management system: device control, scenes, device data and community services on iPhone, iPad and Android. Listed on both stores as enGo智慧管家.'
        : L === 'zhCN'
          ? 'enGo AI智慧中控系统的手机 App：家电控制、情境、设备数据与社区服务，iPhone、iPad 与 Android 皆可用，商店名称为 enGo智慧管家。'
          : 'enGo AI智慧中控系統的手機 App：家電控制、情境、設備數據與社區服務，iPhone、iPad 與 Android 皆可用，商店名稱為 enGo智慧管家。',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TWD' },
      installUrl: ['https://apps.apple.com/tw/app/id6680188565', 'https://play.google.com/store/apps/details?id=tw.smtengo.engohome.android'],
      publisher: { '@type': 'Organization', name: LEGAL_NAME, url: BASE },
    })
    // enGo 安購商城: the fifth product line (2026-09-27). Its own site, so it is an
    // OnlineStore entity owned by the company, not a Product sold on this site.
    blocks.push({
      '@context': 'https://schema.org', '@type': 'OnlineStore',
      name: L === 'en' ? 'enGo Shop' : L === 'zhCN' ? 'enGo 安购商城' : 'enGo 安購商城', alternateName: ['enGo Shop', 'enGo 商城'],
      url: 'https://shoph5.smtengo.com/',
      description: L === 'en'
        ? 'A neighbourhood marketplace for enGo residents: fresh food, daily essentials and smart-home add-ons, delivered to the community lobby.'
        : L === 'zhCN'
          ? '给 enGo 社区住户的社区邻里市集：生鲜、日用与智慧家居配件，送到社区大厅。'
          : '給 enGo 社區住戶的社區鄰里市集：生鮮、日用與智慧家居配件，送到社區大廳。',
      areaServed: 'TW', inLanguage: HTML_LANG[L],
      parentOrganization: { '@type': 'Organization', name: LEGAL_NAME, url: BASE },
      sameAs: [`${BASE}${prefix}/product#shop`],
    })
  }
  if (route.startsWith('/solutions/')) {
    const s = SOLUTIONS.find((x) => `/solutions/${x.id}` === route)
    if (s) blocks.push({
      '@context': 'https://schema.org', '@type': 'Service',
      name: pickL(s.area, L) + (s.product ? ` (${s.product})` : ''),
      ...(s.product ? { alternateName: s.product } : {}),
      description: plain(pickL(s.lede, L)),
      serviceType: pickL(s.area, L),
      areaServed: 'TW',
      url: `${BASE}${prefix}${route}`,
      provider: { '@type': 'Organization', name: LEGAL_NAME, url: BASE },
      ...(s.image ? { image: `${BASE}/images/building/${s.image}-1600.webp` } : {}),
    })
    const vid = s && videoObject(s.video, L, plain(pickL(s.lede, L)))
    if (vid) blocks.push(vid)
  }
  // Prospect Q&A (components/DeskQa.vue): all of it on the home page, one area's on each solution page.
  // The same questions are visible on those pages, as FAQPage markup requires.
  if (route === '/' || route.startsWith('/solutions/')) {
    const area = route === '/' ? null : route.slice('/solutions/'.length)
    const items = QA_ITEMS.filter((q) => q.area === (area || 'general'))
    if (items.length) blocks.push({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: items.map((q) => ({
        '@type': 'Question', name: plain(pickL(q.q, L)),
        acceptedAnswer: { '@type': 'Answer', text: plain(pickL(q.a, L)) },
      })),
    })
  }
  if (route === '/cases') {
    // The page lists every case; the list here names the same pages, in the same order.
    blocks.push({
      '@context': 'https://schema.org', '@type': 'CollectionPage',
      name: shortTitle(ROUTES[route][L][0]), description: ROUTES[route][L][1],
      url: urlFor(route, L), inLanguage: HTML_LANG[L],
      isPartOf: { '@id': `${BASE}${prefix}/#website` },
      publisher: { '@id': `${BASE}/#organization` },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: CASES.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: pickL(c.title, L), url: urlFor(`/cases/${c.id}`, L) }))
      }
    })
  }
  const kase = caseFor(route)
  if (kase) {
    const [title, desc] = CASE_ROUTES[route][L]
    blocks.push({
      '@context': 'https://schema.org', '@type': 'Article',
      headline: pickL(kase.title, L), name: shortTitle(title), description: desc,
      image: [caseImage(kase)],
      url: urlFor(route, L), mainEntityOfPage: urlFor(route, L), inLanguage: HTML_LANG[L],
      articleSection: pickL(kase.category, L),
      contentLocation: { '@type': 'Place', name: pickL(kase.location, L), address: { '@type': 'PostalAddress', addressRegion: pickL(kase.location, L), addressCountry: 'TW' } },
      author: { '@type': 'Organization', '@id': `${BASE}/#organization`, name: 'enGo', url: BASE },
      publisher: { '@id': `${BASE}/#organization` },
      isPartOf: { '@id': `${BASE}${prefix}/#website` }
    })
    const vid = videoObject(kase.video, L, desc)
    if (vid) blocks.push(vid)
  }
  const guide = guideFor(route)
  if (guide) {
    const [, desc] = ROUTES[route][L]
    blocks.push({
      '@context': 'https://schema.org', '@type': 'Article',
      headline: plain(pickL(guide.title, L)), description: desc,
      image: [DEFAULT_OG_IMAGE],
      url: urlFor(route, L), mainEntityOfPage: urlFor(route, L), inLanguage: HTML_LANG[L],
      datePublished: guide.published, dateModified: guide.checked, version: guide.version,
      author: { '@type': 'Organization', '@id': `${BASE}/#organization`, name: 'enGo', url: BASE },
      publisher: { '@id': `${BASE}/#organization` },
      isPartOf: { '@id': `${BASE}${prefix}/#website` },
      citation: guide.checks.flatMap((c) => c.law || []).map((l) => ({ '@type': 'CreativeWork', name: pickL(l.label, L), url: l.href }))
    })
  }
  if (route === '/contact') {
    // Phone and hours are the ones already published (PF_LINKS / the Organization contactPoint).
    blocks.push({
      '@context': 'https://schema.org', '@type': 'ContactPage',
      name: shortTitle(ROUTES[route][L][0]), description: ROUTES[route][L][1],
      url: urlFor(route, L), inLanguage: HTML_LANG[L],
      isPartOf: { '@id': `${BASE}${prefix}/#website` },
      mainEntity: {
        '@type': 'Organization', '@id': `${BASE}/#organization`, name: 'enGo',
        contactPoint: { '@type': 'ContactPoint', ...CONTACT_POINT, hoursAvailable: HOURS }
      }
    })
  }
  if (route === '/tutorial') {
    const faqs = readJson('src/data/faqs.json')
    const howto = readJson('src/data/howto.json').modules || []
    blocks.push({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faqs.slice(0, 30).map((f) => ({
        '@type': 'Question', name: plain(pickL(f.question, L)),
        acceptedAnswer: { '@type': 'Answer', text: plain(pickL(f.answer, L)) },
      })),
    })
    blocks.push({
      '@context': 'https://schema.org', '@type': 'ItemList',
      name: L === 'en' ? 'enGo how-to guides' : 'enGo 操作指南',
      itemListElement: howto.map((m, i) => {
        const shot = (m.steps || []).find((s) => s.image)
        return {
          '@type': 'ListItem', position: i + 1,
          item: {
            '@type': 'HowTo', name: pickL(m.title, L), description: plain(pickL(m.summary, L)),
            url: `${BASE}${prefix}/tutorial#howto-${m.id}`,
            ...(shot ? { image: BASE + shot.image } : {}),
            step: (m.steps || []).map((s, j) => ({
              '@type': 'HowToStep', position: j + 1, name: pickL(s.title, L), text: plain(pickL(s.body, L)),
              ...(s.image ? { image: BASE + s.image } : {}),
            })),
          },
        }
      }),
    })
  }
  const crumbs = breadcrumbFor(route, L)
  if (crumbs) blocks.push(crumbs)
  return blocks
}

const ldScripts = (route, lang) => jsonLdFor(route, lang)
  .map((b) => `  <script type="application/ld+json" data-prerender>${JSON.stringify(b).replace(/</g, '\\u003c')}</script>`)
  .join('\n')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// ---- Crawlable fallback content ------------------------------------------------
// AI crawlers and link scrapers mostly do not run JavaScript, so a shell whose
// <body> is an empty #app shows them nothing. We ship real, visible text inside
// #app; Vue's app.mount('#app') clears the container, so it is replaced on
// hydration with no runtime code. Deliberately NOT display:none: hidden duplicate
// text can be read as cloaking.
const PF_STYLE = `  <style data-prerender>.pf{max-width:60ch;margin:0 auto;padding:24px;font-family:'Noto Sans TC',system-ui,sans-serif;color:#152939}.pf h1{white-space:pre-line}.pf ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px 16px}.pf .pf-list{display:block}.pf .pf-list li{margin:0 0 8px}.pf table{border-collapse:collapse}.pf th,.pf td{padding:6px 8px;text-align:left;vertical-align:top}</style>`
const PF_LINKS = {
  zhCN: { nav: '网站导览', app: 'enGo智慧管家 App', shop: 'enGo 商城', phone: '电话 02-27510218，周一至周五 09:00-18:00', kb: '知识库' },
  zh: { nav: '網站導覽', app: 'enGo智慧管家 App', shop: 'enGo 商城', phone: '電話 02-27510218，週一至週五 09:00-18:00', kb: '知識庫' },
  en: { nav: 'Site navigation', app: 'enGo智慧管家 App', shop: 'enGo Shop', phone: 'Phone 02-27510218, Mon to Fri 09:00-18:00', kb: 'Knowledge base' }
}

const sectionHtml = (sec) => {
  const parts = sec.h2 ? [`<h2>${esc(sec.h2)}</h2>`] : []
  for (const t of sec.ps || []) parts.push(`<p>${esc(t)}</p>`)
  if (sec.table) {
    const cells = (tag, row) => row.map((x, i) => (tag === 'td' && i === 0 ? `<th scope="row">${esc(x)}</th>` : `<${tag}${tag === 'th' ? ' scope="col"' : ''}>${esc(x)}</${tag}>`)).join('')
    parts.push(`<table><caption>${esc(sec.table.caption)}</caption><thead><tr>${cells('th', sec.table.head)}</tr></thead><tbody>${sec.table.rows.map((r) => `<tr>${cells('td', r)}</tr>`).join('')}</tbody></table>`)
  }
  if (sec.items && sec.items.length) parts.push(`<ul class="pf-list">${sec.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`)
  if (sec.links && sec.links.length) parts.push(`<ul class="pf-list">${sec.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.text)}</a></li>`).join('')}</ul>`)
  if (sec.p) parts.push(`<p>${esc(sec.p)}</p>`)
  if (sec.qa) parts.push(sec.qa.map((x) => `<h3>${esc(x.q)}</h3><p>${esc(x.a)}</p>`).join(''))
  return `<section>${parts.join('')}</section>`
}

/** The visible body of a shell: the page's own H1, lede, section headings and Q&A (see shell-content.mjs). */
export function shellBodyHtml(route, lang) {
  const c = shellContentFor(route, lang)
  const crumb = c.crumb ? `<nav aria-label="breadcrumb">${esc(c.crumb.join(' / '))}</nav>` : ''
  return [
    crumb,
    `<h1>${esc(c.h1)}</h1>`,
    c.lede ? `<p>${esc(c.lede)}</p>` : '',
    c.meta ? `<p>${esc(c.meta)}</p>` : '',
    c.note ? `<p>${esc(c.note)}</p>` : '',
    ...c.sections.map(sectionHtml)
  ].join('')
}

function fallbackBlock(route, lang) {
  const t = PF_LINKS[lang]
  const prefix = PREFIXES[lang]
  const href = (r) => (r === '/' ? prefix || '/' : prefix + r)
  const items = Object.keys(ROUTES).map((r) => `<li><a href="${esc(href(r))}">${esc(shortTitle(ROUTES[r][lang][0]))}</a></li>`)
  items.push(
    `<li><a href="https://apps.apple.com/tw/app/id6680188565">${esc(t.app)} (App Store)</a></li>`,
    `<li><a href="https://play.google.com/store/apps/details?id=tw.smtengo.engohome.android">${esc(t.app)} (Google Play)</a></li>`,
    `<li><a href="https://shoph5.smtengo.com/">${esc(t.shop)}</a></li>`
  )
  return `<!--prerender:fallback--><main class="pf" lang="${HTML_LANG[lang]}">${shellBodyHtml(route, lang)}<nav aria-label="${esc(t.nav)}"><ul>${items.join('')}</ul></nav><p class="pf-contact">${esc(t.phone)} <a href="/knowledge-base.md">${esc(t.kb)}</a></p></main><!--/prerender:fallback-->`
}

/** Real alternates: three distinct URLs, which is what makes hreflang valid. */
function hreflangBlock(route) {
  const zhUrl = urlFor(route, 'zh')
  return [
    `  <link rel="alternate" hreflang="zh-Hant" href="${esc(zhUrl)}" />`,
    `  <link rel="alternate" hreflang="zh-Hans" href="${esc(urlFor(route, 'zhCN'))}" />`,
    `  <link rel="alternate" hreflang="en" href="${esc(urlFor(route, 'en'))}" />`,
    `  <link rel="alternate" hreflang="x-default" href="${esc(zhUrl)}" />`
  ].join('\n')
}

export const ogImageFor = (route) => (route.startsWith('/solutions/')
  ? `${BASE}/images/og/solution-${route.slice('/solutions/'.length)}.jpg`
  : CASE_ROUTES[route] ? caseImage(caseFor(route)) : DEFAULT_OG_IMAGE)

/**
 * The hero photo is the LCP element on the home page and on every solution page, and Vue only requests it after the
 * bundle has run (resource load delay 0.55 s of an 11 s LCP in the local mobile trace). Preloading it from the shell
 * with the same srcset / sizes as the <picture> in BuildingHero.vue / solution.vue makes the browser fetch the same
 * candidate immediately.
 */
export function heroPreloadFor(route) {
  let image = null
  if (route === '/') image = readJson('src/data/solutions.json').hero.image
  else if (route.startsWith('/solutions/')) {
    const s = SOLUTIONS.find((x) => `/solutions/${x.id}` === route)
    image = (s && s.image) || readJson('src/data/solutions.json').hero.image
  }
  if (!image) return ''
  const dir = '/images/building'
  const full = `imagesrcset="${dir}/${image}-900.webp 900w, ${dir}/${image}-1600.webp 1600w" imagesizes="100vw" fetchpriority="high" data-prerender`
  if (route !== '/') return `  <link rel="preload" as="image" type="image/webp" ${full} />`
  // Home: phones upright get the 4:3 crop (BuildingHero.vue's first <source>); the media pair makes each device
  // preload only the file its <picture> will pick.
  const phone = '(max-width: 767px) and (orientation: portrait)'
  return [
    `  <link rel="preload" as="image" type="image/webp" media="${phone}" imagesrcset="${dir}/${image}-m-720.webp 720w, ${dir}/${image}-m-1080.webp 1080w" imagesizes="100vw" fetchpriority="high" data-prerender />`,
    `  <link rel="preload" as="image" type="image/webp" media="not all and ${phone}" ${full} />`
  ].join('\n')
}

/**
 * /en and /zh-cn load their messages as a separate chunk (src/i18n.ts). Without a hint the browser finds out only after
 * the entry script has run, which adds a request round trip to every English / Simplified Chinese first view.
 * @param {string} [localeChunk] file name under /assets/ of this language's chunk, if the build produced one.
 */
/**
 * The home view is a lazy route chunk: without a hint the browser asks for it only after the entry script has run,
 * which on a throttled phone put about 2.5 s of waiting between the downloaded hero photo and its first paint
 * (mobile trace, 2026-12-23). Reads Vite's build manifest and returns the view's own JS and CSS plus their static
 * imports, minus the entry chunk the page already loads.
 * @param {string} distDir
 * @returns {Record<string, { js: string[], css: string[] }>} route -> assets
 */
export function routeAssetsFrom(distDir) {
  const p = join(distDir, '.vite', 'manifest.json')
  if (!existsSync(p)) return {}
  const m = JSON.parse(readFileSync(p, 'utf-8'))
  const collect = (key) => {
    const js = new Set(), css = new Set(), seen = new Set()
    const walk = (k) => {
      const c = m[k]
      if (!c || seen.has(k) || c.isEntry) return
      seen.add(k)
      js.add(c.file)
      for (const f of c.css || []) css.add(f)
      for (const i of c.imports || []) walk(i)
    }
    walk(key)
    return { js: [...js], css: [...css] }
  }
  return m['src/views/index.vue'] ? { '/': collect('src/views/index.vue') } : {}
}

export function buildHtml(template, route, lang, localeChunk = '', routeAssets = null) {
  const [title, desc] = metaFor(route)[lang]
  const url = urlFor(route, lang)

  // Idempotency: the "/" zh shell is written over dist/index.html, which the
  // postbuild pass then reads back as its template. Without stripping first,
  // every shell inherits the home page's alternates on top of its own.
  let html = template.replace(/[ \t]*<link rel="alternate" hreflang="[^"]*"[^>]*>\n?/g, '')
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
  html = html.replace(/<meta name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(desc)}" />`)
  html = html.replace(/<meta property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${esc(title)}" />`)
  html = html.replace(/<meta property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${esc(desc)}" />`)
  html = html.replace(/<meta property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${esc(url)}" />`)
  html = html.replace(/<meta property="og:locale"[^>]*\/>/, `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`)
  // Share preview: each solution page shows its own room (LINE / Facebook previews), every
  // other page the site default. Replaced, never appended, so re-running the pass is safe.
  const ogImage = ogImageFor(route)
  html = html.replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${esc(ogImage)}" />`)
  html = html.replace(/<meta property="og:image:alt" content="[^"]*" \/>/, `<meta property="og:image:alt" content="${esc(title)}" />`)
  html = html.replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${esc(ogImage)}" />`)
  // Same idempotency need as the alternates above: twitter:description is not
  // in index.html, this pass adds it, and the postbuild pass reads dist/index.html
  // back as its template — without stripping, every shell ends up with two.
  html = html.replace(/[ \t]*<meta name="twitter:description"[^>]*\/>\n?/g, "")
  html = html.replace(/<meta name="twitter:title"[\s\S]*?\/>/, `<meta name="twitter:title" content="${esc(title)}" />\n  <meta name="twitter:description" content="${esc(desc)}" />`)
  // Replace, don't append — index.html ships its own canonical, and two
  // canonicals per shell would point the whole site at "/".
  html = html.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}" />\n${hreflangBlock(route)}`)
  // The served document should declare the language it is actually in.
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${HTML_LANG[lang]}"`)
  // Structured data: strip what a previous pass injected (idempotency, same reason
  // as the alternates above), then add this route's blocks right before </head>.
  html = html.replace(/[ \t]*<script type="application\/ld\+json" data-prerender>[\s\S]*?<\/script>\n?/g, '')
  // index.html's own Organization / WebSite copy is Traditional Chinese only; every shell gets the per-locale
  // pair from jsonLdFor instead (otherwise /en and /zh-cn would carry the Chinese one twice).
  html = html.replace(/[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '')
  const ld = ldScripts(route, lang)
  if (ld) html = html.replace('</head>', `${ld}\n</head>`)
  // Crawlable fallback content (see fallbackBlock). Strip first: the postbuild
  // pass reads dist/index.html, which already carries the home shell's block.
  html = html.replace(/<!--prerender:fallback-->[\s\S]*?<!--\/prerender:fallback-->/g, '')
  html = html.replace(/[ \t]*<style data-prerender>[\s\S]*?<\/style>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="preload" as="image"[^>]*data-prerender[^>]*>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="modulepreload"[^>]*data-prerender[^>]*>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="preload" as="style"[^>]*data-prerender[^>]*>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="stylesheet" crossorigin href="[^"]*" data-prerender \/>\n?/g, '')
  const preload = heroPreloadFor(route)
  let modulePreload = localeChunk ? `  <link rel="modulepreload" href="/assets/${localeChunk}" data-prerender />\n` : ''
  if (routeAssets) {
    for (const f of routeAssets.js) modulePreload += `  <link rel="modulepreload" href="/${f}" data-prerender />\n`
    // Real stylesheets, not preload hints: Vite's import helper skips a CSS file that already has a
    // <link rel="stylesheet" href> in the page, so the view renders the moment its script runs instead of
    // fetching the CSS again and waiting for it (the preload hint had no crossorigin, so the browser could
    // not reuse it: 0.6 s of the home LCP render delay on slow 4G, trace 2026-12-24). crossorigin matches
    // the request Vite would make.
    for (const f of routeAssets.css) modulePreload += `  <link rel="stylesheet" crossorigin href="/${f}" data-prerender />\n`
  }
  html = html.replace('</head>', `${modulePreload}${preload ? preload + '\n' : ''}${PF_STYLE}\n</head>`)
  html = html.replace(/<div id="app">\s*<\/div>/, () => `<div id="app">${fallbackBlock(route, lang)}</div>`)
  return html
}

// ---- 404 page --------------------------------------------------------------------
// Vercel serves dist/404.html with a real HTTP 404 for every path that is neither a file
// nor an explicit rewrite (vercel.json no longer has a catch-all to index.html, which used
// to answer 200 + the home page for any URL: a soft 404 for every bad link). The page
// cannot know which language the bad URL was in, so it is Traditional Chinese first with the
// English and Simplified lines under it; once the SPA bundle loads, NotFound.vue replaces it
// with the visitor's own language. noindex, no canonical, no hreflang, no structured data.
const NOT_FOUND = {
  title: '找不到頁面 | enGo',
  desc: '這個連結可能已經變更或失效。回到首頁，或前往產品介紹、案例分享與聯絡我們。',
  h1: '這個頁面不存在。',
  lines: [
    { lang: 'zh-Hant', text: '連結可能已經變更或失效。以下是幾個常去的地方：', links: [['/', '首頁'], ['/solutions/home', '解決方案'], ['/contact', '聯絡我們']] },
    { lang: 'zh-Hans', text: '链接可能已经变更或失效。', links: [['/zh-cn', '首页'], ['/zh-cn/solutions/home', '解决方案'], ['/zh-cn/contact', '联系我们']] },
    { lang: 'en', text: 'This page does not exist. The link may have changed or expired.', links: [['/en', 'Home'], ['/en/solutions/home', 'Solutions'], ['/en/contact', 'Contact us']] }
  ]
}

export function build404Html(template) {
  let html = buildHtml(template, '/', 'zh')
  const { title, desc, h1, lines } = NOT_FOUND
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
  html = html.replace(/<meta name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(desc)}" />`)
  html = html.replace(/<meta property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${esc(title)}" />`)
  html = html.replace(/<meta property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${esc(desc)}" />`)
  html = html.replace(/<meta name="twitter:title"[\s\S]*?\/>/, `<meta name="twitter:title" content="${esc(title)}" />`)
  html = html.replace(/[ \t]*<meta name="twitter:description"[^>]*\/>\n?/g, '')
  html = html.replace(/[ \t]*<meta property="og:url"[^>]*\/>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="canonical"[^>]*>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="alternate" hreflang="[^"]*"[^>]*>\n?/g, '')
  html = html.replace(/[ \t]*<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\n?/g, '')
  html = html.replace(/[ \t]*<link rel="preload" as="image"[^>]*>\n?/g, '')
  html = html.replace(/<meta name="robots"[^>]*\/>/, '<meta name="robots" content="noindex, follow" />')
  const blocks = lines.map((l) => `<p lang="${l.lang}">${esc(l.text)}</p><ul>${l.links.map(([h, t]) => `<li><a href="${esc(h)}">${esc(t)}</a></li>`).join('')}</ul>`).join('')
  const body = `<!--prerender:fallback--><main class="pf" lang="zh-Hant"><h1>${esc(h1)}</h1>${blocks}<p class="pf-contact">404</p></main><!--/prerender:fallback-->`
  html = html.replace(/<!--prerender:fallback-->[\s\S]*?<!--\/prerender:fallback-->/, () => body)
  return html
}

export function generatePrerenderShells(distDir) {
  const indexPath = join(distDir, 'index.html')
  if (!existsSync(indexPath)) {
    console.warn('[prerender] dist/index.html missing, skip')
    return 0
  }
  const template = readFileSync(indexPath, 'utf-8')
  let n = 0

  // The messages chunk of each non-default language (src/i18n.ts), hashed by the build: en-<hash>.js, zhCN-<hash>.js.
  const assets = existsSync(join(distDir, 'assets')) ? readdirSync(join(distDir, 'assets')) : []
  const chunkFor = (lang) => (lang === 'zh' ? '' : assets.find((f) => new RegExp(`^${lang}-[\\w-]+\\.js$`).test(f)) || '')

  const routeAssets = routeAssetsFrom(distDir)
  for (const route of [...Object.keys(ROUTES), ...Object.keys(CASE_ROUTES)]) {
    for (const lang of LANGS) {
      const html = buildHtml(template, route, lang, chunkFor(lang), routeAssets[route] || null)
      // zh "/" is dist/index.html itself; everything else gets its own folder.
      const rel = PREFIXES[lang] + (route === '/' && PREFIXES[lang] ? '' : route)
      const outDir = join(distDir, rel)
      mkdirSync(outDir, { recursive: true })
      writeFileSync(join(outDir, 'index.html'), html, 'utf-8')
      console.log(`[prerender] ${rel === '/' ? '' : rel}/index.html  ->  ${metaFor(route)[lang][0]}`)
      n++
    }
  }

  writeFileSync(join(distDir, '404.html'), build404Html(template), 'utf-8')
  console.log('[prerender] 404.html written (served with HTTP 404 by Vercel)')
  console.log(`[prerender] ${n} route shells written to ${distDir}`)
  return n
}

// CLI usage: `node scripts/prerender-meta.mjs`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
  generatePrerenderShells(dist)
}
