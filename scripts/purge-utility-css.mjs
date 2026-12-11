// Drops the spacing / type utility classes nothing uses from the built stylesheet.
//
// src/css/utils/_mixins.scss generates ~16,000 rules (.m-1 … .m-100, .pt-mob-1 … .lh-laptop-150, in every
// breakpoint) and the site uses a few dozen. They were 85% of the 1 MB render-blocking main CSS (80 kB gzipped on
// the wire, 7 s LCP on a mid-range phone in the 2026-12-06 audit). The SCSS is left alone; this runs on the
// emitted CSS (vite generateBundle) and removes a rule only when ALL of these hold:
//   - every selector in its list is a single generated utility class (m|mx|my|mt|mr|mb|ml|p|px|py|pt|pr|pb|pl|fz|lh,
//     optional breakpoint, a number);
//   - none of those class names appears as a token anywhere in src/, index.html or the JS bundle;
//   - the project builds no utility class name dynamically (checked below; the purge is skipped if it does).

const UTILITY = /^\.(?:m|mx|my|mt|mr|mb|ml|p|px|py|pt|pr|pb|pl|fz|lh)(?:-(?:laptop|tab|mob-landscape|mob))?-\d+$/
// 'm-' + x, `mt-${n}`, "pt-mob-" + n: a name assembled at runtime cannot be proven unused.
// A Vue `:key="'m-' + id"` (header.vue) is a list key, not a class, so a name directly after `key=` / `key:` is ignored.
const DYNAMIC = /(?<!key\s*[:=]\s*["'`]?)['"`](?:m|mx|my|mt|mr|mb|ml|p|px|py|pt|pr|pb|pl|fz|lh)(?:-(?:laptop|tab|mob-landscape|mob))?-(?:\$\{|['"`]\s*\+)/

export const tokensOf = (text) => new Set(text.match(/[A-Za-z0-9_-]+/g) || [])
export const hasDynamicUtilityNames = (sources) => sources.some((s) => DYNAMIC.test(s))

/** Split css into top-level [prelude, body|null] items, keeping every byte (strings and url() respected). */
function scan(css, from = 0, to = css.length) {
  const items = []
  let i = from
  let start = from
  let depth = 0
  let quote = ''
  let preludeEnd = -1
  for (; i < to; i++) {
    const c = css[i]
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue }
    if (c === '"' || c === "'") { quote = c; continue }
    if (c === '{') { if (depth === 0) preludeEnd = i; depth++ }
    else if (c === '}') {
      depth--
      if (depth === 0) { items.push({ prelude: css.slice(start, preludeEnd), body: css.slice(preludeEnd + 1, i), raw: css.slice(start, i + 1) }); start = i + 1 }
    } else if (c === ';' && depth === 0) { items.push({ prelude: css.slice(start, i + 1), body: null, raw: css.slice(start, i + 1) }); start = i + 1 }
  }
  if (start < to) items.push({ prelude: css.slice(start, to), body: null, raw: css.slice(start, to) })
  return items
}

const unusedUtility = (selectorList, used) => {
  const sels = selectorList.split(',').map((s) => s.trim())
  return sels.length > 0 && sels.every((s) => UTILITY.test(s) && !used.has(s.slice(1)))
}

function filter(css, used, stats) {
  let out = ''
  for (const it of scan(css)) {
    if (it.body === null) { out += it.raw; continue }
    const p = it.prelude.trim()
    if (p.startsWith('@media') || p.startsWith('@supports')) {
      const inner = filter(it.body, used, stats)
      if (inner.trim() === '') { stats.rules++; continue }
      out += `${it.prelude}{${inner}}`
    } else if (!p.startsWith('@') && unusedUtility(p, used)) {
      stats.rules++
    } else out += it.raw
  }
  return out
}

/** @returns {{ css: string, removed: number }} */
export function purgeUtilityCss(css, usedTokens) {
  const stats = { rules: 0 }
  return { css: filter(css, usedTokens, stats), removed: stats.rules }
}
