import { createI18n } from 'vue-i18n'
import { zhLocale } from './locale/zh'

// Lives outside main.ts so the router, seo.ts and header.vue can use it without
// importing the app entry point (that formed main → router → seo → main and
// main → App → header → main cycles).
//
// Only Traditional Chinese (the default, unprefixed URLs, and the fallback seo.ts reads) ships in the entry
// bundle. English, Simplified Chinese, Japanese, French and Spanish are separate chunks, fetched when a visitor
// lands on /en or /zh-cn or picks the language: together they were ~170 kB of the 917 kB main script that
// every mobile visitor downloaded and parsed before anything rendered (2026-12-06 audit, TBT / LCP).

export type LanguageType = 'zh' | 'zhCN' | 'en' | 'fr' | 'ja' | 'es'

export const i18n = createI18n({
  legacy: false, // Use Composition API mode
  locale: 'zh' as LanguageType,
  globalInjection: true,
  messages: {
    zh: zhLocale
  } as Record<LanguageType, typeof zhLocale>
})

const LOADERS: Record<Exclude<LanguageType, 'zh'>, () => Promise<Record<string, unknown>>> = {
  en: () => import('./locale/en').then((m) => m.enLocale),
  zhCN: () => import('./locale/zhCN').then((m) => m.zhCNLocale),
  fr: () => import('./locale/fr').then((m) => m.frLocale),
  ja: () => import('./locale/ja').then((m) => m.jaLocale),
  es: () => import('./locale/es').then((m) => m.esLocale)
}

const pending = new Map<LanguageType, Promise<void>>()

/** Make sure a language's messages are registered. Resolves at once for languages already loaded. */
export function loadLocale(lang: LanguageType): Promise<void> {
  if (lang === 'zh' || i18n.global.availableLocales.includes(lang)) return Promise.resolve()
  let p = pending.get(lang)
  if (!p) {
    p = LOADERS[lang]()
      .then((messages) => i18n.global.setLocaleMessage(lang, messages as any))
      .finally(() => pending.delete(lang))
    pending.set(lang, p)
  }
  return p
}

/**
 * Switch the UI language. Synchronous for a language that is already loaded; otherwise the messages are
 * fetched first and the locale is set when they arrive (a failed fetch leaves the current language). Callers
 * that need the language in place (the router guard) await the returned promise.
 */
export const changeLocale = (code: string): Promise<void> => {
  const lang = code as LanguageType
  if (lang === 'zh' || i18n.global.availableLocales.includes(lang)) {
    i18n.global.locale.value = lang
    return Promise.resolve()
  }
  return loadLocale(lang).then(
    () => { i18n.global.locale.value = lang },
    (err) => { console.error(`[i18n] could not load "${lang}"`, err) }
  )
}
