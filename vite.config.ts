import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Per-route <head> meta lives in scripts/prerender-meta.mjs — the same module
// npm postbuild runs. Delegating here rather than keeping a second copy of the
// route table: the two drifted before, and the build-time copy silently won.
// /knowledge-base.md 是給機器抓的單檔知識庫，由 src/data/*.json 產生。
// 做成 plugin 而不是 npm prebuild 的理由見 scripts/gen-knowledge-md.mjs 的註解：
// Vercel 不跑 npm run build，掛在 npm 生命週期上等於在 production 不存在。
// buildStart 早於 vite 複製 publicDir，所以產物一定進得了 dist。
function knowledgeBase() {
  return {
    name: 'engo-knowledge-base',
    async buildStart() {
      const { generateKnowledgeMd } = await import('./scripts/gen-knowledge-md.mjs')
      generateKnowledgeMd()
      // 禁句清單也對外提供：後端的語音知識庫在另一個 repo（engo-services-mesh），
      // 沒辦法 import 這支檔，只能抓 https://www.smtengo.com/forbidden-claims.json。
      // 從 src/data 複製而非另存一份，才不會又變成兩個真相。
      const { copyFileSync } = await import('node:fs')
      copyFileSync('src/data/forbidden-claims.json', 'public/forbidden-claims.json')
    }
  }
}

// The spacing / type utility classes the SCSS generates but nothing uses are 85% of the main stylesheet.
// Removed from the emitted CSS only, with a fail-safe: see scripts/purge-utility-css.mjs.
function purgeUtilityCss() {
  return {
    name: 'engo-purge-utility-css',
    apply: 'build' as const,
    enforce: 'post' as const,
    async generateBundle(_: unknown, bundle: Record<string, any>) {
      const { purgeUtilityCss: purge, tokensOf, hasDynamicUtilityNames } = await import('./scripts/purge-utility-css.mjs')
      const { readdirSync, readFileSync, statSync } = await import('node:fs')
      const { join, extname } = await import('node:path')
      const texts: string[] = [readFileSync('index.html', 'utf-8')]
      const walk = (dir: string) => {
        for (const n of readdirSync(dir)) {
          const f = join(dir, n)
          if (statSync(f).isDirectory()) walk(f)
          else if (['.vue', '.ts', '.js', '.html', '.json'].includes(extname(f))) texts.push(readFileSync(f, 'utf-8'))
        }
      }
      walk('src')
      for (const chunk of Object.values(bundle)) if (chunk.type === 'chunk') texts.push(chunk.code)
      if (hasDynamicUtilityNames(texts)) {
        console.warn('[purge-css] a utility class name is built at runtime; leaving the stylesheet untouched')
        return
      }
      const used = tokensOf(texts.join('\n'))
      for (const asset of Object.values(bundle)) {
        if (asset.type !== 'asset' || !String(asset.fileName).endsWith('.css')) continue
        const before = String(asset.source)
        const { css, removed } = purge(before, used)
        if (removed) {
          asset.source = css
          console.log(`[purge-css] ${asset.fileName}: ${removed} unused utility rules removed, ${(before.length / 1024).toFixed(0)} kB -> ${(css.length / 1024).toFixed(0)} kB`)
        }
      }
    }
  }
}

// sitemap.xml is generated here, not hand-edited: <lastmod> comes from git (scripts/sitemap.mjs).
function sitemap() {
  return {
    name: 'engo-sitemap',
    apply: 'build' as const,
    async closeBundle() {
      const { buildSitemap } = await import('./scripts/sitemap.mjs')
      const { writeFileSync } = await import('node:fs')
      writeFileSync(fileURLToPath(new URL('./dist/sitemap.xml', import.meta.url)), buildSitemap(), 'utf-8')
    }
  }
}

function prerenderMeta() {
  return {
    name: 'engo-prerender-meta',
    apply: 'build' as const,
    async closeBundle() {
      const { generatePrerenderShells } = await import('./scripts/prerender-meta.mjs')
      generatePrerenderShells(fileURLToPath(new URL('./dist', import.meta.url)))
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), knowledgeBase(), purgeUtilityCss(), prerenderMeta(), sitemap()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  css: { modules: { localsConvention: 'camelCase' } },
  // dist/.vite/manifest.json: scripts/prerender-meta.mjs reads it to preload the home view's chunks from the shell.
  build: { manifest: true },
  // Compile-time feature flags: drop what the site does not use from the entry script.
  // No component uses the Options API (data/methods/computed options) and i18n runs in Composition mode (legacy: false).
  // __VUE_I18N_FULL_INSTALL__ stays on: /product uses <i18n-t>.
  define: {
    __VUE_OPTIONS_API__: 'false',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    __VUE_I18N_LEGACY_API__: 'false',
    __VUE_I18N_FULL_INSTALL__: 'true',
    __INTLIFY_PROD_DEVTOOLS__: 'false'
  },
  // host: true binds IPv4 + IPv6 + LAN. Without it Vite sometimes binds
  // [::1] only, and browsers resolving localhost to 127.0.0.1 get
  // connection refused — "the dev site is down" while curl says 200.
  server: { host: true }
})
