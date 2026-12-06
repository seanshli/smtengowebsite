import { describe, expect, it } from 'vitest'
import { hasDynamicUtilityNames, purgeUtilityCss, tokensOf } from './purge-utility-css.mjs'

const CSS = [
  '@charset "UTF-8";',
  '.m-1{margin:.25rem}.m-2{margin:.5rem}.mt-mob-3{margin-top:.75rem}',
  '@media (max-width: 768px){.m-mob-1{margin:.25rem}.m-mob-2{margin:.5rem}}',
  '@media (max-width: 768px){.m-mob-9{margin:1rem}.hero{color:red}}',
  '.card .m-1{margin:0}',
  '.a,.m-5{margin:0}',
  '.bg{background:url("data:image/svg+xml,%3Csvg%20a=\'{x}\'%3E")}',
  '@font-face{font-family:x;src:url(a.woff2)}',
  '.fz-12{font-size:3rem}.lh-3{line-height:1}'
].join('')

describe('purgeUtilityCss', () => {
  const used = tokensOf('<div class="m-2 mt-mob-3 lh-3"></div> m-mob-2')
  const { css, removed } = purgeUtilityCss(CSS, used)

  it('keeps used utilities, at top level and inside @media', () => {
    expect(css).toContain('.m-2{margin:.5rem}')
    expect(css).toContain('.mt-mob-3{')
    expect(css).toContain('.m-mob-2{margin:.5rem}')
    expect(css).toContain('.lh-3{line-height:1}')
  })
  it('drops unused utilities and the @media blocks that become empty', () => {
    expect(css).not.toContain('.m-1{margin:.25rem}')
    expect(css).not.toContain('.m-mob-1')
    expect(css).not.toContain('.fz-12')
    expect(removed).toBeGreaterThanOrEqual(4)
  })
  it('never touches anything that is not a pure utility selector', () => {
    expect(css).toContain('.card .m-1{margin:0}') // compound selector
    expect(css).toContain('.a,.m-5{margin:0}') // mixed selector list
    expect(css).toContain('.hero{color:red}') // non-utility rule inside a media block that lost its siblings
    expect(css).toContain('.bg{background:url("data:image/svg+xml,%3Csvg%20a=\'{x}\'%3E")}') // braces inside a string
    expect(css).toContain('@font-face{font-family:x;src:url(a.woff2)}')
    expect(css.startsWith('@charset "UTF-8";')).toBe(true)
  })
  it('leaves balanced braces', () => {
    expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length)
  })
})

describe('dynamic class-name guard', () => {
  it('flags a utility name assembled at runtime', () => {
    expect(hasDynamicUtilityNames(['<div :class="`mt-${n}`">'])).toBe(true)
    expect(hasDynamicUtilityNames(['const c = "pt-mob-" + n'])).toBe(true)
  })
  it('ignores list keys and static names (header.vue :key="\'m-\' + s.id")', () => {
    expect(hasDynamicUtilityNames([`:key="'m-' + s.id"`, 'key:"m-"+s.id', '<p class="mt-4 px-2">'])).toBe(false)
  })
})
