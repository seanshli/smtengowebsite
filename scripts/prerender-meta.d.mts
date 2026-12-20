// Type declaration for the prerender helper imported by vite.config.ts
export function generatePrerenderShells(distDir: string): number
export function buildHtml(template: string, route: string, lang: 'zh' | 'zhCN' | 'en', localeChunk?: string): string
export function jsonLdFor(route: string, lang: 'zh' | 'zhCN' | 'en'): Record<string, unknown>[]
export function heroPreloadFor(route: string): string
