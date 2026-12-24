import { stripLocalePrefix } from '@/utils/localePaths'

// The five 關於 enGo pages read as one story (about facelift, 2026-12-24): the header's panel,
// each page's chapter bar and its "next chapter" card all come from this list, so the order,
// titles and pictures stay in step. Titles and leads reuse the pages' own copy (no new claims).

export interface ChapterImage {
  src: string
  srcset?: string
  /** a generated 示意 picture: shown with the 示意圖 tag wherever it appears */
  sample?: boolean
}

export interface AboutChapter {
  to: string
  /** vue-i18n key of the page title */
  titleKey: string
  /** vue-i18n key of the page's own subtitle, or inline copy when the page has no key */
  leadKey?: string
  lead?: { zh: string; zhCN: string; en: string; ja: string; fr: string; es: string }
  image: ChapterImage
  /** the team chapter shows the real portraits instead of one picture */
  portraits?: string[]
}

export const TEAM_PORTRAITS = ['/images/team/sean-li.jpg', '/images/team/eric-chang.jpg', '/images/team/jacky-chang.jpg', '/images/team/enzo-chang.jpg']

export const aboutChapters: AboutChapter[] = [
  {
    to: '/brand',
    titleKey: 'brand.brandStoryTitle',
    leadKey: 'brand.intextLogo',
    image: { src: '/images/brand-morning.jpg' }
  },
  {
    to: '/core',
    titleKey: 'coreValueTitle',
    leadKey: 'coreValueSubtitle',
    image: {
      src: '/images/building/room-home-1600.webp',
      srcset: '/images/building/room-home-900.webp 900w, /images/building/room-home-1600.webp 1600w',
      sample: true
    }
  },
  {
    to: '/mission',
    titleKey: 'missionTitle',
    leadKey: 'missionSubtitle',
    image: { src: '/images/mission-family.jpg' }
  },
  {
    to: '/team',
    titleKey: 'teamTitle',
    leadKey: 'teamSubtitle',
    image: { src: '/images/team/sean-li.jpg' },
    portraits: TEAM_PORTRAITS
  },
  {
    to: '/ecosystem',
    titleKey: 'ecosystemTitle',
    lead: {
      zh: '雲端、設備與生活服務，一個平台，串起整個生態。',
      zhCN: '云端、设备与生活服务，一个平台，串起整个生态。',
      en: 'Cloud, devices, and everyday services, one platform, one connected ecosystem.',
      ja: 'クラウド、デバイス、暮らしのサービスを、ひとつのプラットフォームでつなぐエコシステム。',
      fr: 'Cloud, appareils et services du quotidien : une seule plateforme, un écosystème connecté.',
      es: 'Nube, dispositivos y servicios cotidianos: una sola plataforma, un ecosistema conectado.'
    },
    image: {
      src: '/images/building/hero-building-dusk-1600.webp',
      srcset: '/images/building/hero-building-dusk-900.webp 900w, /images/building/hero-building-dusk-1600.webp 1600w',
      sample: true
    }
  }
]

/** Index of the chapter whose route the path is on (ignores a locale prefix such as /en). */
export function chapterIndex(path: string): number {
  const bare = stripLocalePrefix(path)
  return aboutChapters.findIndex((c) => bare === c.to || bare.startsWith(c.to + '/'))
}
