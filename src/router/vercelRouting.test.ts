import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToRegexp } from 'path-to-regexp'
// @ts-expect-error -- plain .mjs build script
import { ROUTES, CASE_ROUTES, PREFIXES, LANGS } from '../../scripts/prerender-meta.mjs'
import { routes } from './routes'
import casesData from '@/data/cases.json'

// Production answers every URL with the platform's routing, not the SPA's: since the catch-all
// rewrite to /index.html was removed (it answered 200 + the home page for any bad URL), a path
// is served only if it is a file, a prerendered shell, a redirect or an explicit rewrite.
// This test replays Vercel's precedence (redirects, then the filesystem, then rewrites, then
// dist/404.html with HTTP 404) over vercel.json, and asserts that every path the router can
// render is covered, so a new route cannot silently turn into a 404.
const ROOT = resolve(__dirname, '../..')
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8'))

const walk = (dir: string, base = ''): string[] =>
  readdirSync(dir).flatMap((n) => {
    const rel = `${base}/${n}`
    return statSync(join(dir, n)).isDirectory() ? walk(join(dir, n), rel) : [rel]
  })

// What dist/ holds: everything under public/, the generated shells, 404.html, and the generated
// files that vite writes into dist (sitemap.xml, knowledge-base.md, forbidden-claims.json).
const FILES = new Set<string>([
  ...walk(join(ROOT, 'public')),
  '/index.html', '/404.html', '/sitemap.xml', '/knowledge-base.md', '/forbidden-claims.json'
])
for (const route of [...Object.keys(ROUTES), ...Object.keys(CASE_ROUTES)]) {
  for (const lang of LANGS as string[]) {
    const prefix = (PREFIXES as Record<string, string>)[lang]
    FILES.add(`${prefix}${route === '/' ? '' : route}/index.html`)
  }
}

const compile = (source: string) => pathToRegexp(source)
type Outcome = { kind: 'redirect'; to: string } | { kind: 'file'; file: string } | { kind: 'rewrite'; to: string } | { kind: '404' }

export function resolveVercel(path: string): Outcome {
  for (const r of vercel.redirects) {
    if (r.has) continue // host redirects (web. / w2.) never apply to www
    const m = compile(r.source).exec(path)
    if (m) return { kind: 'redirect', to: r.destination }
  }
  const clean = path.replace(/\/$/, '') || ''
  if (FILES.has(path)) return { kind: 'file', file: path }
  if (FILES.has(`${clean}/index.html`)) return { kind: 'file', file: `${clean}/index.html` }
  for (const r of vercel.rewrites) {
    if (compile(r.source).exec(path)) return { kind: 'rewrite', to: r.destination }
  }
  return { kind: '404' }
}

// Every concrete path the router can render. Dynamic segments are expanded from the data
// that feeds them; the catch-all is excluded on purpose (it is the 404).
const solutionIds = (routes.find((r: any) => r.name === 'solution')!.path as string).match(/\(([^)]+)\)/)![1].split('|')
const caseIds = (casesData as { id: number }[]).map((c) => String(c.id))
function routerPaths(): string[] {
  const out: string[] = []
  const visit = (rs: any[], parent = '') => {
    for (const r of rs) {
      if (String(r.path).startsWith('/:pathMatch')) continue
      const full = r.path.startsWith('/') ? r.path : `${parent}/${r.path}`.replace(/\/$/, '')
      if (r.children) visit(r.children, full)
      const p = full || '/'
      if (p.includes(':id(')) solutionIds.forEach((id) => out.push(p.replace(/:id\([^)]*\)/, id)))
      else if (p.includes(':id')) caseIds.forEach((id) => out.push(p.replace(':id', id)))
      else out.push(p)
    }
  }
  visit(routes)
  return [...new Set(out)]
}

describe('vercel.json routing: every router path is served, unknown paths are a real 404', () => {
  const paths = routerPaths()

  it('covers the three locales of every content route plus the tool routes', () => {
    expect(paths).toEqual(expect.arrayContaining([
      '/', '/en', '/zh-cn', '/product', '/en/product', '/zh-cn/product', '/tutorial', '/legal',
      '/solutions/home', '/en/solutions/shop', '/zh-cn/solutions/integration', '/cases/5', '/en/cases/26',
      '/login', '/success', '/display', '/admin', '/admin/members', '/admin/profile'
    ]))
  })

  it.each(routerPaths())('%s is served (file, shell or rewrite), never 404', (p) => {
    const o = resolveVercel(p)
    expect(o.kind, JSON.stringify(o)).not.toBe('404')
    expect(o.kind).not.toBe('redirect')
  })

  it('prerendered routes resolve to their own shell, not the generic index.html', () => {
    for (const route of Object.keys(ROUTES)) {
      for (const lang of LANGS as string[]) {
        const prefix = (PREFIXES as Record<string, string>)[lang]
        const url = `${prefix}${route === '/' ? '' : route}` || '/'
        const o = resolveVercel(url)
        const expected = `${prefix}${route === '/' ? '' : route}/index.html`
        if (url === '/') expect(o).toEqual({ kind: 'file', file: '/index.html' })
        else expect(o, url).toEqual({ kind: 'file', file: expected })
      }
    }
  })

  it('every case id in cases.json is routable and an unknown one is a 404', () => {
    for (const lang of ['', '/en', '/zh-cn']) {
      // Each case has its own prerendered shell (2026-12-24); the rewrite points at it, never at the home shell.
      for (const id of caseIds) expect(['file', 'rewrite']).toContain(resolveVercel(`${lang}/cases/${id}`).kind)
      const rw = vercel.rewrites.find((r: any) => r.source.startsWith(`${lang}/cases/:id(`))
      expect(rw.destination).toBe(`${lang}/cases/:id/index.html`)
      expect(resolveVercel(`${lang}/cases/9999`).kind).toBe('404')
      expect(resolveVercel(`${lang}/cases/abc`).kind).toBe('404')
    }
  })

  it('public files and the API are never shadowed', () => {
    for (const f of ['/llms.txt', '/robots.txt', '/sitemap.xml', '/site.webmanifest', '/favicon.ico', '/privacy.html', '/docs/engo-w601-sgs.pdf', '/knowledge-base.md'])
      expect(resolveVercel(f).kind, f).toBe('file')
    expect(resolveVercel('/api/contact')).toEqual({ kind: 'rewrite', to: '/api/$1' })
    expect(resolveVercel('/api/line/webhook').kind).toBe('rewrite')
  })

  it.each([
    '/nonexistent-xyz', '/manifest.webmanifest', '/ai.txt', '/.well-known/security.txt',
    '/en/nonexistent', '/zh-cn/nonexistent', '/solutions/unknown', '/solutions/home/extra', '/admin2', '/product/extra'
  ])('%s is a real 404', (p) => {
    expect(resolveVercel(p).kind, p).toBe('404')
  })

  it('wrong-case spellings are never answered with the generic index.html (home content under a foreign URL)', () => {
    // Vercel matches rewrite sources case-insensitively, so /Product reaches the /product rewrite and
    // is served the product shell, whose self-referencing canonical is /product. What must not happen
    // is the old behaviour: index.html (home) for a URL that is not the home page.
    for (const p of ['/Product', '/EN', '/ZH-CN/product', '/Solutions/Home'])
      expect(resolveVercel(p), p).not.toEqual({ kind: 'rewrite', to: '/index.html' })
  })

  it('has no catch-all rewrite to /index.html (that is what made every bad URL a 200)', () => {
    const wild = vercel.rewrites.filter((r: any) => r.destination === '/index.html' && /^\/\(?[.*]|:path\*$|\(\.\*\)$/.test(r.source) && r.source !== '/admin/:path*')
    expect(wild).toEqual([])
  })

  it('does not publish a security.txt (it needs a contact address, which stays out of this repo)', () => {
    expect(existsSync(join(ROOT, 'public/.well-known/security.txt'))).toBe(false)
  })

  it('redirects: /zh to the root locale, /solutions to the landing, real aliases, legacy hosts and /zh-hans kept', () => {
    expect(resolveVercel('/zh')).toEqual({ kind: 'redirect', to: '/' })
    expect(resolveVercel('/zh/product')).toEqual({ kind: 'redirect', to: '/:path*' })
    expect(resolveVercel('/zh/')).toEqual({ kind: 'redirect', to: '/' })
    expect(resolveVercel('/zh-hans/')).toEqual({ kind: 'redirect', to: '/zh-cn' })
    expect(resolveVercel('/solutions')).toEqual({ kind: 'redirect', to: '/solutions/home' })
    expect(resolveVercel('/en/solutions')).toEqual({ kind: 'redirect', to: '/en/solutions/home' })
    for (const r of vercel.redirects.filter((x: any) => !x.has)) {
      const dest = r.destination.replace(/[?#].*$/, '').replace(/\/:path\*$/, '') || '/'
      if (dest.includes(':')) continue
      expect(resolveVercel(dest).kind, `${r.source} -> ${r.destination}`).not.toMatch(/404|redirect/)
    }
    expect(vercel.redirects.filter((r: any) => r.has).map((r: any) => r.has[0].value)).toEqual(['web.smtengo.com', 'w2.smtengo.com'])
  })
})
