// Title and description of one case page (/cases/:id), shared by the prerendered shell
// (scripts/prerender-meta.mjs) and the runtime <head> update (src/utils/seo.ts), so the title a crawler reads in
// the shell is the title the hydrated page keeps. Plain module, no imports: it runs in Node and in the bundle.

/** "案例分享 | enGo ..." -> "案例分享" */
export const shortTitle = (t) => String(t || '').split(/ [|-] /)[0].trim()

const plain = (s) => String(s || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/<[^>]+>/g, '').replace(/\s*\n+\s*/g, ' ').trim()

/** Cut at the last sentence or clause end that fits, else at the limit. */
export function clip(s, max = 150) {
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const end = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('. '), cut.lastIndexOf('；'), cut.lastIndexOf('，'), cut.lastIndexOf(', '))
  return (end > max * 0.5 ? cut.slice(0, end + 1) : cut).trim()
}

/**
 * @param c one entry of src/data/cases.json
 * @param pick (localized object) => string in the wanted language
 * @param casesTitle the /cases page title in that language (seo.cases.title)
 * @param sep list separator for that language
 * @returns [title, description]
 */
export function caseMeta(c, pick, casesTitle, sep = '、') {
  const title = `${pick(c.title)} | enGo ${shortTitle(casesTitle)}`
  const d = c.details || {}
  const intro = plain(pick(d.intro)) || [pick(c.description), pick(c.location)].filter(Boolean).join(sep)
  const feats = (d.features && pick(d.features)) || []
  const extra = Array.isArray(feats) && feats.length ? feats.slice(0, 3).map(plain).join(sep) : ''
  const desc = extra && intro.length < 90 ? `${intro} ${extra}` : intro
  return [title, clip(desc)]
}
